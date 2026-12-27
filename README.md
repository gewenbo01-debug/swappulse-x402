# SwapPulse x402 · Zero-Key Base DEX Swap Quotes, Calldata, ERC-20 totalSupply & Liquidity

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-swappulse-x402-1c827978/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-swappulse-x402-1c827978)

Compare live DEX swap quotes across KyberSwap, OpenOcean, and ParaSwap, assemble slippage-guarded executable calldata, inspect on-chain ERC-20/721 `totalSupply()` via EVM RPC, and audit DexScreener pool liquidity via Base USDC x402 & MCP.

## Links

- **Live:** [swappulse.psyverse.fun](https://swappulse.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/swappulse-x402](https://github.com/gewenbo01-debug/swappulse-x402)
- **MCP Endpoint:** `https://swappulse.psyverse.fun/mcp`
- **All-Kit Bundle:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)

## Paid x402 Endpoints (Base Mainnet USDC)

- `GET/POST /api/swap/quote` (`$0.002`) — 3-aggregator DEX swap quote (KyberSwap + OpenOcean + ParaSwap)
- `GET/POST /api/swap/calldata` (`$0.004`) — Executable router calldata + ERC-20 approve builder
- `GET/POST /api/token/supply` (`$0.001`) — Live EVM RPC `totalSupply()`, `decimals()`, `symbol()`, `balanceOf` & `allowance`
- `GET/POST /api/pool/liquidity` (`$0.002`) — DexScreener pool TVL, 24h volume & $1k-$50k slippage depth

## Quick Start

```bash
npx -y github:gewenbo01-debug/swappulse-x402 --sample
npx -y github:gewenbo01-debug/swappulse-x402 --quote base WETH USDC 1
npx -y github:gewenbo01-debug/swappulse-x402 --supply base USDC
npx -y github:gewenbo01-debug/swappulse-x402 --stdio
```

## Part of Psyverse

Part of the [Psyverse](https://psyverse.fun) portfolio by [gewenbo.eth](https://psyverse.fun/payment).
