# SealedRate — Confidential Creator Payouts

Brand encrypts rate/cap/rules. Creator encrypts views/US share. Zama FHE
computes the capped payout on ciphertexts on **BSC testnet (chain 97)** —
neither side reveals rates or views. Only the creator can decrypt their
payout; only the brand can decrypt total spent.

BNB Privacy Hackathon, Zama track (Confidential Onchain Finance).
Upgrade of ZK ClipProof (Stellar): same creator-payout problem, new
mechanism — FHE computation instead of ZK proof, both sides' numbers secret.

## How it works
- `createCampaign`: encrypted rate (milli-USD/1k views), cap, min views, min US bps
- `submitClaim`: encrypted views + US bps -> eligibility, gross, cap all under FHE
- Payout handle ACL: creator only. Total-spent ACL: brand only.
- Double claim blocked; views >10M pay 0 (overflow guard).

Honest limit: FHE proves maths on submitted numbers, not that views are
true. Production needs platform-signed analytics + ERC-7984 cUSDT settlement
(Zama cUSDCMock on BSC testnet: `0xbD875FBC6048461f703691793049Da082CeF9e78`).

## Stack
Hardhat 3 + `@fhevm/solidity` 0.14.9 (`ZamaMultiChainConfig`, BSC testnet
built in), `@fhevm/hardhat-plugin-v3` 0.14.1, Solidity 0.8.27 viaIR.
Based on official `zama-ai/fhevm-hardhat-template`.

## Run
```bash
npm install
npm test   # 6 FHE tests: valid / below-min / low-US / cap / total / double-claim
```

## Deploy BSC testnet (needs approval + testnet wallet, free tBNB faucet)
```bash
BSC_TESTNET_PRIVATE_KEY=0x... npm run deploy:bscTestnet
```
Testnet only. No real funds.

## Live demo (judge path, no wallet needed)
- Frontend: `frontend/index.html` — brand/creator views, presets
  (valid / below-minimum / low-US / cap), live BSC testnet campaignCount read,
  links to real encrypted campaign + claim txs. Serve: `python3 -m http.server --directory frontend`
- Temporary hosted copy (expires 2026-12-31): https://muse.ai/files/1451420171383373/1191888640294784/vh0m5e9sqw6bvw33nr15x7nx/index.html
- Permanent free host after public repo: GitHub Pages (Settings → Pages → deploy from branch, folder /frontend) or Render Static Site (free, publish dir `frontend`).

## Contract (BSC testnet chain 97)
`0x84ef0c6ff0ce9ec5d0616f1019a376461eb84d00` — proof in PROOF.md.

## V2 settlement (compiled, not yet deployed)
`contracts/SealedRateV2.sol`: ERC-7984 cUSDCMock settlement
(`0xbD875FBC6048461f703691793049Da082CeF9e78`, 6dp). Brand: wrap USDCMock →
`setOperator(SealedRateV2, until)` → `fund()`. Claim computes payout under
FHE and `confidentialTransfer`s milli-USD×1000 micro-cUSDC to creator.
Deploy needs ~0.001 tBNB (current brand balance ~0.00017) + wrap/fund txs.

## Public GitHub repo (user step)
1. Create empty public repo `IBcoast/sealedrate` (no README).
2. Settings → Deploy keys → add Muse public key with write access.
3. Muse pushes; enable Pages from `/frontend` for permanent demo URL.
