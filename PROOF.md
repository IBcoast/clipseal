# SealedRate BSC testnet proof

Status 2026-12-29: **deployed + encrypted campaign/claim verified on BSC testnet (chain 97)**. No mainnet/real funds.

- Brand/deployer (throwaway, testnet only): `0x56b9646f039916305c3565dAAFB712A2aF164043`
- Creator (throwaway, testnet only): `0x9BB0fA5A65D29df1334A771bd15b4625d8CFCDb6`
- Keys: `.sealedrate-wallet.json`, mode 0600, gitignored. Never printed/committed.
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
