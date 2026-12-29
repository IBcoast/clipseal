// ClipSeal V2 (ERC-7984 cUSDC settlement) BSC testnet proof.
// Resumable: state in .v2-proof-state.json (gitignored). Testnet only.
import { createPublicClient, createWalletClient, http, defineChain, parseEther, formatEther, parseAbi } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { createFhevmClient, initFhevmRuntime, setFhevmRuntimeConfig } from '@fhevm/sdk/viem';
import { bscTestnet, sepolia } from '@fhevm/sdk/chains';
import { sepolia as sepoliaChain } from 'viem/chains';
import fs from 'node:fs';

const CUSDC = '0xbD875FBC6048461f703691793049Da082CeF9e78';
const USDC = '0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC';
const FUND_MICRO = 100_000_000n; // $100 escrow

const walletFile = fs.existsSync('.clipseal-wallet.json') ? '.clipseal-wallet.json' : '.sealedrate-wallet.json';
const wallet = JSON.parse(fs.readFileSync(walletFile, 'utf8'));
const art = JSON.parse(fs.readFileSync('artifacts/contracts/ClipSealV2.sol/ClipSealV2.json', 'utf8'));
const bytecode = typeof art.bytecode === 'string' ? art.bytecode : art.bytecode.object;

const chain = defineChain({ id: 97, name: 'BSC Testnet', nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 }, rpcUrls: { default: { http: ['https://data-seed-prebsc-1-s1.binance.org:8545'] } } });
const pub = createPublicClient({ chain, transport: http() });
const brand = privateKeyToAccount(wallet.privateKey);
const creator = privateKeyToAccount(wallet.creator.privateKey);
const bw = createWalletClient({ account: brand, chain, transport: http() });
const cw = createWalletClient({ account: creator, chain, transport: http() });
const gasPrice = await pub.getGasPrice();

const stateFile = '.v2-proof-state.json';
const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));

async function balances(tag) {
  const b = await pub.getBalance({ address: brand.address });
  const c = await pub.getBalance({ address: creator.address });
  console.log(tag, 'brand', formatEther(b), 'creator', formatEther(c));
  return { b, c };
}
await balances('start');
console.log('gasPrice gwei', Number(gasPrice) / 1e9);

async function step(name, fn) {
  if (state[name]) { console.log(name, 'already done', state[name]); return state[name]; }
  const hash = await fn();
  const rc = await pub.waitForTransactionReceipt({ hash });
  console.log(name, 'tx', hash, 'gasUsed', rc.gasUsed.toString(), rc.status);
  if (rc.status !== 'success') throw new Error(name + ' reverted: ' + hash);
  state[name] = hash; state[name + 'Gas'] = rc.gasUsed.toString(); save();
  await balances('after ' + name);
  return hash;
}

// 1. Deploy V2 wired to cUSDCMock
if (!state.contract) {
  const hash = await bw.deployContract({ abi: art.abi, bytecode, args: [CUSDC], gasPrice });
  const rc = await pub.waitForTransactionReceipt({ hash });
  console.log('deploy tx', hash, 'gasUsed', rc.gasUsed.toString(), rc.status, 'contract', rc.contractAddress);
  if (rc.status !== 'success' || !rc.contractAddress) throw new Error('deploy failed');
  state.deployTx = hash; state.deployGas = rc.gasUsed.toString(); state.contract = rc.contractAddress; save();
  await balances('after deploy');
} else console.log('contract already', state.contract);
const addr = state.contract;

const usdcAbi = parseAbi([
  'function mint(address,uint256)',
  'function approve(address,uint256) returns (bool)',
  'function balanceOf(address) view returns (uint256)',
]);
const cusdcAbi = parseAbi([
  'function wrap(address,uint256) returns (bytes32)',
  'function setOperator(address,uint48)',
  'function confidentialBalanceOf(address) view returns (bytes32)',
  'function isOperator(address,address) view returns (bool)',
]);

// 2. Mint + approve + wrap $100, authorize V2 as operator
await step('mintTx', () => bw.writeContract({ address: USDC, abi: usdcAbi, functionName: 'mint', args: [brand.address, FUND_MICRO], gasPrice }));
await step('approveTx', () => bw.writeContract({ address: USDC, abi: usdcAbi, functionName: 'approve', args: [CUSDC, FUND_MICRO], gasPrice }));
await step('wrapTx', () => bw.writeContract({ address: CUSDC, abi: cusdcAbi, functionName: 'wrap', args: [brand.address, FUND_MICRO], gasPrice }));
const until = BigInt(Math.floor(Date.now() / 1000) + 7 * 24 * 3600);
await step('setOperatorTx', () => bw.writeContract({ address: CUSDC, abi: cusdcAbi, functionName: 'setOperator', args: [addr, until], gasPrice }));
console.log('isOperator', await pub.readContract({ address: CUSDC, abi: cusdcAbi, functionName: 'isOperator', args: [brand.address, addr] }));

// 3. Encrypted campaign (same params as V1: $5/1k, cap $750, min 1000 views, min 40% US)
setFhevmRuntimeConfig({}); await initFhevmRuntime();
const sepPub = createPublicClient({ chain: sepoliaChain, transport: http('https://ethereum-sepolia-rpc.publicnode.com') });
const fhevm = createFhevmClient({ publicClient: pub, chain: bscTestnet, options: { keyVerification: { chain: sepolia, client: sepPub } } });
async function enc(value, user) {
  const r = await fhevm.encryptValue({ value: { type: 'euint64', value: BigInt(value) }, contractAddress: addr, userAddress: user });
  return [r.encryptedValue, r.inputProof];
}
if (!state.campaignTx) {
  const rate = await enc(5000, brand.address);
  const cap = await enc(750000, brand.address);
  const minV = await enc(1000, brand.address);
  const minUs = await enc(4000, brand.address);
  await step('campaignTx', () => bw.writeContract({ address: addr, abi: art.abi, functionName: 'createCampaign', args: [rate[0], rate[1], cap[0], cap[1], minV[0], minV[1], minUs[0], minUs[1]], gasPrice }));
} else console.log('campaign already', state.campaignTx);

// 4. Fund escrow with encrypted $100
if (!state.fundTx) {
  const amt = await enc(FUND_MICRO, brand.address);
  await step('fundTx', () => bw.writeContract({ address: addr, abi: art.abi, functionName: 'fund', args: [0n, amt[0], amt[1]], gasPrice }));
} else console.log('fund already', state.fundTx);

// 5. Top up creator for claim gas, then encrypted claim (1691 views, 55% US -> $8.455)
const { c: creatorBal } = await balances('before claim');
if (creatorBal < parseEther('0.00014')) {
  await step('topupTx', () => bw.sendTransaction({ to: creator.address, value: parseEther('0.00012'), gasPrice }));
}
if (!state.claimTx) {
  const views = await enc(1691, creator.address);
  const us = await enc(5500, creator.address);
  await step('claimTx', () => cw.writeContract({ address: addr, abi: art.abi, functionName: 'submitClaim', args: [0n, views[0], views[1], us[0], us[1]], gasPrice }));
} else console.log('claim already', state.claimTx);

// 6. Verify handles
state.payoutHandle = await pub.readContract({ address: addr, abi: art.abi, functionName: 'getPayout', args: [0n, creator.address] });
state.settledHandle = await pub.readContract({ address: addr, abi: art.abi, functionName: 'getSettled', args: [0n, creator.address] });
state.totalHandle = await pub.readContract({ address: addr, abi: art.abi, functionName: 'getTotalSpent', args: [0n] });
state.creatorConfBalHandle = await pub.readContract({ address: CUSDC, abi: cusdcAbi, functionName: 'confidentialBalanceOf', args: [creator.address] });
state.escrowConfBalHandle = await pub.readContract({ address: CUSDC, abi: cusdcAbi, functionName: 'confidentialBalanceOf', args: [addr] });
state.campaignCount = (await pub.readContract({ address: addr, abi: art.abi, functionName: 'campaignCount' })).toString();
const fin = await balances('final');
state.finalBrand = formatEther(fin.b); state.finalCreator = formatEther(fin.c);
save();
console.log(JSON.stringify(state, null, 2));

process.exit(0);
