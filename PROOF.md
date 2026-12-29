# SealedRate BSC testnet proof

Status 2026-12-29: **blocked on tBNB faucet** (user step below). No mainnet/real funds.

- Brand/deployer (throwaway, testnet only): `0x56b9646f039916305c3565dAAFB712A2aF164043`
- Creator (throwaway, testnet only): `0x9BB0fA5A65D29df1334A771bd15b4625d8CFCDb6`
- Keys: `.sealedrate-wallet.json`, mode 0600, gitignored. Never printed/committed.
- Chain 97 RPC verified (`eth_chainId` = 0x61). Both balances 0 tBNB at check.
- Local proof: tests 6/6 (valid $8.455, below-min 0, low-US 0, cap $750, total, double-claim).

## Faucet blocker (checked 2026-12-29)
- Official BNB faucet: 0.3 tBNB/day but requires ≥0.002 BNB on BSC mainnet at same
  address + captcha. Throwaway wallet has 0; agent wallet mainnet balance
  0.0001158 BNB is also below threshold.
- QuickNode / Chainstack: mainnet-balance / API-key gates. thirdweb: wallet
  connect + sign-in (0.01 tBNB/day). No programmatic no-gate faucet found;
  direct API probes returned web pages, no drip.

## User step (one of)
1. thirdweb faucet https://thirdweb.com/binance-testnet — connect any wallet,
   claim 0.01 tBNB to brand address above (or claim to own wallet and send
   0.005 tBNB to brand address on BSC testnet chain 97).
2. Official faucet https://www.bnbchain.org/en/testnet-faucet from a wallet
   holding ≥0.002 mainnet BNB, send tBNB to brand address.
3. BNB Chain Discord/Telegram faucet bot with brand address.

0.01 tBNB is enough: deploy + campaign + claim + creator top-up.

## After funding (Muse runs)
```bash
BSC_TESTNET_PRIVATE_KEY=<from .sealedrate-wallet.json> npm run deploy:bscTestnet
# then encrypted campaign/claim/decrypt proof, record contract + tx hashes here
```
