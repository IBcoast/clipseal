import { createPublicClient, createWalletClient, http, defineChain, parseEther, formatEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { createFhevmClient, initFhevmRuntime, setFhevmRuntimeConfig } from '@fhevm/sdk/viem';
import { bscTestnet, sepolia } from '@fhevm/sdk/chains';
import { sepolia as sepoliaChain } from 'viem/chains';
import fs from 'node:fs';

const wallet = JSON.parse(fs.readFileSync('.sealedrate-wallet.json', 'utf8'));
const art = JSON.parse(fs.readFileSync('artifacts/contracts/SealedRate.sol/SealedRate.json', 'utf8'));
const bytecode = typeof art.bytecode === 'string' ? art.bytecode : art.bytecode.object;
const chain = defineChain({ id: 97, name: 'BSC Testnet', nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 }, rpcUrls: { default: { http: ['https://data-seed-prebsc-1-s1.binance.org:8545'] } } });
const pub = createPublicClient({ chain, transport: http() });
const brand = privateKeyToAccount(wallet.privateKey);
const creator = privateKeyToAccount(wallet.creator.privateKey);
const bw = createWalletClient({ account: brand, chain, transport: http() });
const cw = createWalletClient({ account: creator, chain, transport: http() });
const gasPrice = await pub.getGasPrice();
console.log('gasPrice', gasPrice.toString(), 'brandBal', formatEther(await pub.getBalance({ address: brand.address })), 'creatorBal', formatEther(await pub.getBalance({ address: creator.address })));

const deployHash='0xd274138c29ec0bbf5991a74926d9867404db5279ff7fe3de98dc43c8cc5a53b0'; const addr='0x84ef0c6ff0ce9ec5d0616f1019a376461eb84d00'; console.log('resuming contract',addr);

// top up creator 0.00012
const topHash='0x6d6679a0cf0d775b38da5f6ed810d10f225a19d8fedff3d6c859828047b15ba6';
console.log('topupTx', topHash, 'brandBal', formatEther(await pub.getBalance({ address: brand.address })));

setFhevmRuntimeConfig({}); await initFhevmRuntime();
const sepPub = createPublicClient({ chain: sepoliaChain, transport: http('https://ethereum-sepolia-rpc.publicnode.com') });
const fhevm = createFhevmClient({ publicClient: pub, chain: bscTestnet, options: { keyVerification: { chain: sepolia, client: sepPub } } });
async function enc(value, user) {
  const r = await fhevm.encryptValue({ value: { type: 'euint64', value: BigInt(value) }, contractAddress: addr, userAddress: user });
  return [r.encryptedValue, r.inputProof];
}
const rate = await enc(5000, brand.address);
const cap = await enc(750000, brand.address);
const minV = await enc(1000, brand.address);
const minUs = await enc(4000, brand.address);
const campHash = await bw.writeContract({ address: addr, abi: art.abi, functionName: 'createCampaign', args: [rate[0], rate[1], cap[0], cap[1], minV[0], minV[1], minUs[0], minUs[1]], gasPrice });
const campRc = await pub.waitForTransactionReceipt({ hash: campHash });
console.log('campaignTx', campHash, 'gasUsed', campRc.gasUsed.toString(), campRc.status, 'brandBal', formatEther(await pub.getBalance({ address: brand.address })));

const views = await enc(1691, creator.address);
const us = await enc(5500, creator.address);
const claimHash = await cw.writeContract({ address: addr, abi: art.abi, functionName: 'submitClaim', args: [0n, views[0], views[1], us[0], us[1]], gasPrice });
const claimRc = await pub.waitForTransactionReceipt({ hash: claimHash });
console.log('claimTx', claimHash, 'gasUsed', claimRc.gasUsed.toString(), claimRc.status);
const payoutHandle = await pub.readContract({ address: addr, abi: art.abi, functionName: 'getPayout', args: [0n, creator.address] });
const totalHandle = await pub.readContract({ address: addr, abi: art.abi, functionName: 'getTotalSpent', args: [0n] });
console.log('payoutHandle', payoutHandle);
console.log('totalHandle', totalHandle);
console.log('finalBrandBal', formatEther(await pub.getBalance({ address: brand.address })), 'finalCreatorBal', formatEther(await pub.getBalance({ address: creator.address })));
fs.writeFileSync('/tmp/sealedrate-proof.json', JSON.stringify({ contract: addr, deployHash, topHash, campHash, claimHash, payoutHandle, totalHandle }, null, 2));
