# ClipSeal BSC testnet proof

Status 2026-12-29: **deployed + encrypted campaign/claim verified on BSC testnet (chain 97)**. No mainnet/real funds.

- Brand/deployer (throwaway, testnet only): `0x56b9646f039916305c3565dAAFB712A2aF164043`
- Creator (throwaway, testnet only): `0x9BB0fA5A65D29df1334A771bd15b4625d8CFCDb6`
- Keys: `.clipseal-wallet.json`, mode 0600, gitignored. Never printed/committed.
- Faucet claim received: 0.0005 tBNB to brand (enough at 0.1 gwei gas price).
- Local proof: tests 6/6 (valid $8.455, below-min 0, low-US 0, cap $750, total, double-claim).

## On-chain (BSC testnet, chain 97)
- Contract: `0x84ef0c6ff0ce9ec5d0616f1019a376461eb84d00`
  - Explorer: https://testnet.bscscan.com/address/0x84ef0c6ff0ce9ec5d0616f1019a376461eb84d00
- Deploy tx: `0xd274138c29ec0bbf5991a74926d9867404db5279ff7fe3de98dc43c8cc5a53b0` (gas 1,019,994, success)
- Creator top-up tx: `0x6d6679a0cf0d775b38da5f6ed810d10f225a19d8fedff3d6c859828047b15ba6` (0.00012 tBNB)
- Encrypted campaign tx: `0x0fdd2fc1711bf42bee92675b181cf3ef555c08af7e16a3301bdcb77733efa88f` (gas 1,092,154, success)
  - Encrypted params: rate $5.00/1k views, cap $750, min 1,000 views, min 40% US
- Encrypted claim tx: `0xf1df5cd03d500a9422cccc73d3f45ca5cc038d96364ff2d360b1b7fe8dde1855` (gas 797,523, success)
  - Encrypted inputs: 1,691 views, 55% US, expected payout $8.455 (8455 milli), creator-only decrypt ACL
- Payout handle: `0x4e456c7960b11378e3cc1990141cc07b8913edda15ff00000000000000610500`
- Total-spent handle: `0xbeb5b628cb94987f550d592c8c0e8b0d4385a5641dff00000000000000610500`
- Final balances: brand 0.0001666852 tBNB, creator 0.0000402477 tBNB
- Reproduce: `node scripts/deploy-proof.mjs` (resumes recorded contract)

## V2 ERC-7984 cUSDC settlement (2026-12-29)
- Contract: `0x1a9a2c8fb15d0e25cdb8a5abb296e0544b01befe`
  - Explorer: https://testnet.bscscan.com/address/0x1a9a2c8fb15d0e25cdb8a5abb296e0544b01befe
  - Settlement token: cUSDCMock `0xbD875FBC6048461f703691793049Da082CeF9e78` (ERC-7984, 6dp, rate 1), underlying USDCMock `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC`
- Brand balance before: 0.0006666852 tBNB (after second 0.0005 faucet claim); gas price 0.1 gwei
- Deploy tx: `0x3d68f09159666b9971dbb7a02b263a2b5db154c73d61d520ad3eeb288eeb9537` (gas 1,205,341, success)
- Mint 100 USDCMock tx: `0x13553fcfa11cf5f91dd4d019c69ec1aa8c2f82cb3766522e3d9d2089c6f7aab3` (gas 52,575)
- Approve tx: `0x6e80f7784a7f08d9fc7c09923352da98a01111e9324389329e6ff1f1474868c4` (gas 46,892)
- Wrap 100 USDCMock -> cUSDCMock tx: `0xa586f48095cb1443b2be54657f233c75ecabf808e8f0cca1f6c7dcd1e11aac1e` (gas 374,961)
- setOperator(ClipSealV2) tx: `0x819b33ff1bcfe5f9c966f5951e3de074deda8570a1a8d183798d61ce787cd7ef` (gas 51,210, isOperator verified true)
- Encrypted campaign tx: `0xbf3b8c1a6a9ca25d882e1f880ff566692c9f1fcde582841fb63a2883bf7435ff` (gas 1,092,197; rate $5.00/1k, cap $750, min 1,000 views, min 40% US)
- Fund escrow (encrypted $100) tx: `0x964fc3ba4edca056c2cde07aa96a685d86bb4c27badba03d2988b4f0e0c09223` (gas 658,571)
- Creator top-up tx: `0xe1831b463629dab4bfc40569b9408e61534339528d31c04fbaf04a91ec405be3` (0.00012 tBNB)
- Encrypted claim + settlement tx: `0xc39c265ffc32eb3dbc8c6898b5b2d9d28d440d8f4b5a11f64802fe399ce5d219` (gas 1,228,585, success)
  - Encrypted inputs: 1,691 views, 55% US, expected payout $8.455 = 8,455,000 micro-cUSDC settled escrow -> creator via confidentialTransfer
- Payout handle: `0x43d621f4f367d91e09d464bb0a9d454a36b2c10305ff00000000000000610500`
- Settled handle: `0x21047bd258a589a85aa28bd3998d5ff00121f713e3ff00000000000000610500`
- Total-spent handle: `0x656b20d57a8dee670971da5f35a0187f7e52e3f35eff00000000000000610500`
- Creator cUSDCMock balance handle: `0x357317e428ff9934566603391dafd49757d44eb19eff00000000000000610500` (non-zero; creator-only decrypt)
- Escrow cUSDCMock balance handle: `0x09e15bc92c44a7c0ba307870f811b863bcd26665e4ff00000000000000610500`
- campaignCount: 1
- Final balances: brand 0.0001964105 tBNB, creator 0.0000373892 tBNB
- Reproduce: `node scripts/deploy-v2-proof.mjs` (resumes recorded state)
