# ClipSeal — Confidential Creator Payouts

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
true. Production needs platform-signed analytics. Settlement is live in V2
via ERC-7984 cUSDCMock on BSC testnet
(`0xbD875FBC6048461f703691793049Da082CeF9e78`, underlying USDCMock
`0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC`).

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
- Live: https://ibcoast.github.io/clipseal/ (GitHub Pages)

## Contracts (BSC testnet chain 97)
- V1 (FHE payout): `0x84ef0c6ff0ce9ec5d0616f1019a376461eb84d00`
- V2 (FHE payout + ERC-7984 cUSDC settlement):
  `0x1a9a2c8fb15d0e25cdb8a5abb296e0544b01befe` — deployed + funded + claim
  settled 2026-12-29, full tx list in PROOF.md.

## V2 settlement (live)
`contracts/ClipSealV2.sol`: brand mints USDCMock → approves → `wrap()` to
cUSDCMock → `setOperator(ClipSealV2, until)` → encrypted `fund()` escrow.
Creator claim computes payout under FHE and `confidentialTransfer`s
milli-USD×1000 micro-cUSDC escrow → creator in the same tx.
Proof: $100 escrow funded, 1,691 views / 55% US claim settled expected
$8.455 (8,455,000 micro-cUSDC), creator confidential-balance handle non-zero.
Reproduce: `node scripts/deploy-v2-proof.mjs`.

## Repo
https://github.com/IBcoast/clipseal
