/**
 * Discovery descriptors for SwapPulse x402: /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  getSampleCalldata,
  getSampleLiquidity,
  getSampleQuote,
  getSampleSupply,
} from "./swapEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/swap/quote`,
      pricing: "$0.002 USDC (Base)",
      description: "Live 3-aggregator Base & EVM DEX swap quote (KyberSwap, OpenOcean, ParaSwap)",
      accepts: buildAccept(
        PRICING.quoteAtomic,
        "Multi-aggregator Base & EVM DEX swap quote ($0.002 Base USDC)",
        `${baseUrl}/api/swap/quote`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/swap/calldata`,
      pricing: "$0.004 USDC (Base)",
      description: "Executable slippage-guarded Base & EVM DEX swap calldata + ERC-20 approve builder",
      accepts: buildAccept(
        PRICING.calldataAtomic,
        "Executable Base & EVM DEX swap calldata + approve builder ($0.004 Base USDC)",
        `${baseUrl}/api/swap/calldata`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/token/supply`,
      pricing: "$0.001 USDC (Base)",
      description: "On-chain ERC-20 / ERC-721 totalSupply(), decimals, symbol & optional allowance via RPC",
      accepts: buildAccept(
        PRICING.supplyAtomic,
        "Live ERC-20/ERC-721 totalSupply() & allowance RPC oracle ($0.001 Base USDC)",
        `${baseUrl}/api/token/supply`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/pool/liquidity`,
      pricing: "$0.002 USDC (Base)",
      description: "DexScreener pool TVL, 24h volume & $1k/$10k/$50k slippage depth estimator",
      accepts: buildAccept(
        PRICING.liquidityAtomic,
        "DEX pool liquidity depth & slippage impact oracle ($0.002 Base USDC)",
        `${baseUrl}/api/pool/liquidity`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Base & Multi-Chain DEX Swap Quotes, Calldata, ERC-20 totalSupply & Pool Liquidity Oracle`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/quote`,
    resources: [
      `${baseUrl}/api/swap/quote`,
      `${baseUrl}/api/swap/calldata`,
      `${baseUrl}/api/token/supply`,
      `${baseUrl}/api/pool/liquidity`,
    ],
    accepts: endpoints[0].accepts,
    provider: {
      name: SERVICE_NAME,
      description:
        "Zero-API-key Base & EVM DEX swap quotes (KyberSwap/OpenOcean/ParaSwap), executable calldata, ERC-20/721 totalSupply() RPC & pool liquidity via Base USDC x402 or MCP.",
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      url: baseUrl,
      github: GITHUB_REPO_URL,
      paymentPortal: PAYMENT_PORTAL,
      bundleHub: HUB_URL,
    },
    mcp: {
      transport: "streamable-http",
      url: `${baseUrl}/mcp`,
      tools: [
        "get_swap_quote",
        "build_swap_calldata",
        "get_token_supply",
        "get_pool_liquidity",
        "get_swap_quote_paid",
        "build_swap_calldata_paid",
        "get_token_supply_paid",
        "get_pool_liquidity_paid",
      ],
    },
    endpoints,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key Base & EVM DEX swap quotes, calldata assembly, ERC-20/721 totalSupply() RPC, and pool liquidity oracle.",
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    registryName: `io.github.gewenbo01-debug/${SERVICE_ID}`,
    homepage: baseUrl,
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Base & EVM DEX swap quotes (KyberSwap/OpenOcean/ParaSwap), slippage-guarded router calldata, ERC-20/721 totalSupply() RPC, and DexScreener pool liquidity via Base USDC x402 or MCP.",
      "x-guidance":
        "Use FREE /api/sample/quote, /api/sample/calldata, /api/sample/supply, /api/sample/liquidity for previews. Use PAID /api/swap/quote ($0.002), /api/swap/calldata ($0.004), /api/token/supply ($0.001), or /api/pool/liquidity ($0.002) via Base USDC x402.",
      contact: { name: "Gewenbo", url: PAYMENT_PORTAL },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "healthCheck",
          summary: "Service health & payment config",
          security: [],
          responses: { "200": { description: "Healthy service status" } },
        },
      },
      "/api/sample/quote": {
        get: {
          operationId: "sampleSwapQuote",
          summary: "Free DEX swap quote sample",
          security: [],
          responses: {
            "200": { description: "Sample DEX quote", content: { "application/json": { example: getSampleQuote() } } },
          },
        },
      },
      "/api/sample/calldata": {
        get: {
          operationId: "sampleSwapCalldata",
          summary: "Free DEX swap calldata sample",
          security: [],
          responses: {
            "200": { description: "Sample swap calldata", content: { "application/json": { example: getSampleCalldata() } } },
          },
        },
      },
      "/api/sample/supply": {
        get: {
          operationId: "sampleTokenSupply",
          summary: "Free ERC-20 totalSupply sample",
          security: [],
          responses: {
            "200": { description: "Sample token supply", content: { "application/json": { example: getSampleSupply() } } },
          },
        },
      },
      "/api/sample/liquidity": {
        get: {
          operationId: "samplePoolLiquidity",
          summary: "Free DEX pool liquidity sample",
          security: [],
          responses: {
            "200": { description: "Sample pool liquidity", content: { "application/json": { example: getSampleLiquidity() } } },
          },
        },
      },
      "/api/swap/quote": {
        get: {
          operationId: "getSwapQuoteX402",
          summary: "Live 3-aggregator Base & EVM DEX swap quote ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "chain", in: "query", required: true, schema: { type: "string", default: "base" } },
            { name: "tokenIn", in: "query", required: true, schema: { type: "string", default: "WETH" } },
            { name: "tokenOut", in: "query", required: true, schema: { type: "string", default: "USDC" } },
            { name: "amount", in: "query", required: true, schema: { type: "string", default: "1" } },
          ],
          responses: {
            "200": { description: "Multi-aggregator swap quote", content: { "application/json": { example: getSampleQuote() } } },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postSwapQuoteX402",
          summary: "Live 3-aggregator Base & EVM DEX swap quote via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["chain", "tokenIn", "tokenOut", "amount"],
                  properties: {
                    chain: { type: "string", default: "base" },
                    tokenIn: { type: "string", default: "WETH" },
                    tokenOut: { type: "string", default: "USDC" },
                    amount: { type: "string", default: "1" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Multi-aggregator swap quote", content: { "application/json": { example: getSampleQuote() } } },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/swap/calldata": {
        get: {
          operationId: "getSwapCalldataX402",
          summary: "Executable slippage-guarded Base & EVM DEX swap calldata ($0.004 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.004", currency: "USD" },
          },
          parameters: [
            { name: "chain", in: "query", required: true, schema: { type: "string", default: "base" } },
            { name: "tokenIn", in: "query", required: true, schema: { type: "string", default: "WETH" } },
            { name: "tokenOut", in: "query", required: true, schema: { type: "string", default: "USDC" } },
            { name: "amount", in: "query", required: true, schema: { type: "string", default: "0.1" } },
            { name: "sender", in: "query", required: true, schema: { type: "string" } },
            { name: "slippageBps", in: "query", required: false, schema: { type: "integer", default: 50 } },
          ],
          responses: {
            "200": { description: "Executable swap calldata & approve data", content: { "application/json": { example: getSampleCalldata() } } },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postSwapCalldataX402",
          summary: "Executable slippage-guarded Base & EVM DEX swap calldata via POST ($0.004 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.004", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["chain", "tokenIn", "tokenOut", "amount", "sender"],
                  properties: {
                    chain: { type: "string", default: "base" },
                    tokenIn: { type: "string", default: "WETH" },
                    tokenOut: { type: "string", default: "USDC" },
                    amount: { type: "string", default: "0.1" },
                    sender: { type: "string" },
                    recipient: { type: "string" },
                    slippageBps: { type: "integer", default: 50 },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Executable swap calldata & approve data", content: { "application/json": { example: getSampleCalldata() } } },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/token/supply": {
        get: {
          operationId: "getTokenSupplyX402",
          summary: "Live ERC-20 / ERC-721 totalSupply(), decimals & allowance via RPC ($0.001 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.001", currency: "USD" },
          },
          parameters: [
            { name: "chain", in: "query", required: true, schema: { type: "string", default: "base" } },
            { name: "contract", in: "query", required: true, schema: { type: "string", default: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" } },
            { name: "holder", in: "query", required: false, schema: { type: "string" } },
            { name: "spender", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "On-chain token supply & metadata", content: { "application/json": { example: getSampleSupply() } } },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postTokenSupplyX402",
          summary: "Live ERC-20 / ERC-721 totalSupply(), decimals & allowance via POST ($0.001 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.001", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["chain", "contract"],
                  properties: {
                    chain: { type: "string", default: "base" },
                    contract: { type: "string", default: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
                    holder: { type: "string" },
                    spender: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "On-chain token supply & metadata", content: { "application/json": { example: getSampleSupply() } } },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/pool/liquidity": {
        get: {
          operationId: "getPoolLiquidityX402",
          summary: "DEX pool TVL, 24h volume & $1k-$50k slippage depth oracle ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "chain", in: "query", required: true, schema: { type: "string", default: "base" } },
            { name: "token", in: "query", required: true, schema: { type: "string", default: "AERO" } },
          ],
          responses: {
            "200": { description: "DEX pool liquidity & slippage depth", content: { "application/json": { example: getSampleLiquidity() } } },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postPoolLiquidityX402",
          summary: "DEX pool TVL, 24h volume & $1k-$50k slippage depth via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["chain", "token"],
                  properties: {
                    chain: { type: "string", default: "base" },
                    token: { type: "string", default: "AERO" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "DEX pool liquidity & slippage depth", content: { "application/json": { example: getSampleLiquidity() } } },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/mcp": {
        post: {
          operationId: "mcpStreamableHttp",
          summary: "Model Context Protocol (MCP) Streamable HTTP JSON-RPC endpoint",
          security: [],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { type: "object" },
              },
            },
          },
          responses: { "200": { description: "MCP JSON-RPC 2.0 response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key Base & multi-chain EVM DEX swap quotes (KyberSwap, OpenOcean, ParaSwap), executable router calldata, ERC-20/721 totalSupply() RPC, and DexScreener pool liquidity via Base USDC x402 or MCP.

## Base URL
${baseUrl}

## Free Endpoints
- GET ${baseUrl}/api/health
- GET ${baseUrl}/api/sample/quote
- GET ${baseUrl}/api/sample/calldata
- GET ${baseUrl}/api/sample/supply
- GET ${baseUrl}/api/sample/liquidity

## Paid x402 Endpoints (Base Mainnet USDC, PayTo ${PAY_TO_ADDRESS})
- GET/POST ${baseUrl}/api/swap/quote ($0.002) — params: chain, tokenIn, tokenOut, amount
- GET/POST ${baseUrl}/api/swap/calldata ($0.004) — params: chain, tokenIn, tokenOut, amount, sender, slippageBps
- GET/POST ${baseUrl}/api/token/supply ($0.001) — params: chain, contract, holder, spender
- GET/POST ${baseUrl}/api/pool/liquidity ($0.002) — params: chain, token

## MCP & CLI
- Streamable HTTP MCP: ${baseUrl}/mcp
- Registry: io.github.gewenbo01-debug/${SERVICE_ID}
- CLI: npx -y github:gewenbo01-debug/${SERVICE_ID} --stdio
`;
}
