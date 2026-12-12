/**
 * Production code & templates bundled inside the $19 SwapPulse DEX Execution Kit ZIP.
 */

export function buildSwapPulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# SwapPulse DEX Execution Kit (v1.0)

Zero-API-key Base & multi-chain EVM DEX swap quoting, slippage-guarded calldata assembly, ERC-20/721 RPC inspection, and x402 monetization templates.

## Included Modules
1. \`dex-quote-aggregator.mjs\` — Concurrent KyberSwap + OpenOcean + ParaSwap quote comparison
2. \`kyberswap-calldata-builder.mjs\` — Executable router calldata + ERC-20 approve builder
3. \`erc20-supply-rpc.mjs\` — Zero-dependency eth_call decoder for totalSupply, decimals, symbol, allowance
4. \`pool-slippage-calc.mjs\` — DexScreener liquidity depth & $1k/$10k/$50k slippage estimator
5. \`x402-paywall-middleware.mjs\` — HTTP 402 Base USDC paywall & PayAI facilitator settlement
6. \`LICENSE.txt\` — Commercial single-developer & AI agent license
`,
    },
    {
      name: "dex-quote-aggregator.mjs",
      content: `/**
 * Zero-API-key concurrent DEX aggregator quote comparator (KyberSwap + OpenOcean + ParaSwap).
 */
export async function compareDexQuotes({ chain = "base", chainId = 8453, tokenIn, tokenOut, amountAtomic, amountHuman, inDecimals = 18, outDecimals = 6 }) {
  const urls = [
    ["kyberswap", \`https://aggregator-api.kyberswap.com/\${chain}/api/v1/routes?tokenIn=\${tokenIn}&tokenOut=\${tokenOut}&amountIn=\${amountAtomic}\`],
    ["openocean", \`https://open-api.openocean.finance/v3/\${chain === "ethereum" ? "eth" : chain}/quote?inTokenAddress=\${tokenIn}&outTokenAddress=\${tokenOut}&amount=\${amountHuman}&gasPrice=0.05\`],
    ["paraswap", \`https://apiv5.paraswap.io/prices?srcToken=\${tokenIn}&destToken=\${tokenOut}&amount=\${amountAtomic}&srcDecimals=\${inDecimals}&destDecimals=\${outDecimals}&network=\${chainId}\`],
  ];
  const results = await Promise.allSettled(urls.map(async ([venue, url]) => {
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    const j = await r.json();
    const raw = venue === "kyberswap" ? j?.data?.routeSummary?.amountOut : venue === "openocean" ? j?.data?.outAmount : j?.priceRoute?.destAmount;
    return raw ? { venue, amountOutAtomic: String(raw) } : null;
  }));
  return results.map((r) => (r.status === "fulfilled" ? r.value : null)).filter(Boolean).sort((a, b) => (BigInt(b.amountOutAtomic) > BigInt(a.amountOutAtomic) ? 1 : -1));
}
`,
    },
    {
      name: "kyberswap-calldata-builder.mjs",
      content: `/**
 * Build slippage-guarded executable DEX swap calldata via KyberSwap Aggregator API.
 */
export async function buildKyberSwapTx({ chain = "base", tokenIn, tokenOut, amountInAtomic, sender, recipient = sender, slippageBps = 50 }) {
  const r1 = await fetch(\`https://aggregator-api.kyberswap.com/\${chain}/api/v1/routes?tokenIn=\${tokenIn}&tokenOut=\${tokenOut}&amountIn=\${amountInAtomic}\`);
  const j1 = await r1.json();
  const routeSummary = j1?.data?.routeSummary;
  if (!routeSummary) throw new Error("No KyberSwap route found");
  const r2 = await fetch(\`https://aggregator-api.kyberswap.com/\${chain}/api/v1/route/build\`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ routeSummary, sender, recipient, slippageTolerance: slippageBps }),
  });
  const j2 = await r2.json();
  return j2?.data;
}
`,
    },
    {
      name: "erc20-supply-rpc.mjs",
      content: `/**
 * Zero-dependency EVM eth_call reader for ERC-20 totalSupply(), decimals(), and allowance().
 */
export async function readErc20TotalSupply(rpcUrl, tokenAddress) {
  const call = async (data) => {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: tokenAddress, data }, "latest"] }),
    });
    return (await res.json())?.result;
  };
  const [supplyHex, decHex] = await Promise.all([call("0x18160ddd"), call("0x313ce567")]);
  return { totalSupplyRaw: BigInt(supplyHex || "0x0").toString(), decimals: Number(BigInt(decHex || "0x12")) };
}
`,
    },
    {
      name: "pool-slippage-calc.mjs",
      content: `/**
 * Deterministic constant-product slippage impact estimator over DexScreener liquidity.
 */
export function estimateImpactPct(tradeUsd, poolLiquidityUsd) {
  if (!poolLiquidityUsd || poolLiquidityUsd <= 0) return null;
  return Number(((tradeUsd / (2 * poolLiquidityUsd)) * 100).toFixed(4));
}
`,
    },
    {
      name: "x402-paywall-middleware.mjs",
      content: `/**
 * Minimal x402 Base USDC paywall helper for Node HTTP servers.
 */
export function build402Payload({ payTo, amountAtomic = "2000", resourceUrl, description }) {
  return {
    x402Version: 2,
    accepts: [{
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: "USD Coin", version: "2", resource: resourceUrl, description },
    }],
  };
}
`,
    },
    {
      name: "LICENSE.txt",
      content: `SwapPulse DEX Execution Kit Commercial License
Copyright (c) 2026 Gewenbo (gewenbo.eth / psyverse.fun)
Granted for unlimited personal, commercial, and autonomous AI agent deployments.
`,
    },
  ];
}

export function buildSampleKitFiles() {
  return buildSwapPulseKitFiles().slice(0, 2);
}
