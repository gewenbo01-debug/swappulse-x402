/**
 * Streamable HTTP & stdio MCP Server for SwapPulse x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  fetchPoolLiquidity,
  fetchSwapCalldata,
  fetchSwapQuote,
  fetchTokenSupply,
  getSampleCalldata,
  getSampleLiquidity,
  getSampleQuote,
  getSampleSupply,
  validateCalldataParams,
  validateLiquidityParams,
  validateSupplyParams,
  validateSwapParams,
} from "./swapEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_swap_quote",
    description:
      "Compare live DEX swap quotes across KyberSwap, OpenOcean, and ParaSwap on Base, Arbitrum, Optimism, Polygon, or Ethereum (or pass sample=true).",
    annotations: {
      title: "Multi-Aggregator DEX Swap Quote",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string", description: "base, arbitrum, optimism, polygon, or ethereum" },
        tokenIn: { type: "string", description: "Symbol (WETH, USDC, AERO) or 0x token address" },
        tokenOut: { type: "string", description: "Symbol (USDC, WETH, DEGEN) or 0x token address" },
        amount: { type: "string", description: "Human input amount (e.g. '1' or '0.25')" },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "build_swap_calldata",
    description:
      "Assemble slippage-guarded DEX swap router calldata (to, data, value, minAmountOut) plus ERC-20 approve calldata without custodying private keys (or pass sample=true).",
    annotations: {
      title: "DEX Swap Calldata Builder",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string" },
        tokenIn: { type: "string" },
        tokenOut: { type: "string" },
        amount: { type: "string" },
        sender: { type: "string", description: "0x sender wallet address" },
        recipient: { type: "string", description: "Optional 0x recipient address" },
        slippageBps: { type: "integer", minimum: 1, maximum: 500 },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_token_supply",
    description:
      "Query live ERC-20 or ERC-721 totalSupply(), decimals, symbol, name, and optional holder balanceOf/allowance via redundant EVM RPCs (or pass sample=true).",
    annotations: {
      title: "ERC-20 / ERC-721 totalSupply RPC Oracle",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string" },
        contract: { type: "string", description: "0x token address or known symbol" },
        holder: { type: "string", description: "Optional 0x holder address" },
        spender: { type: "string", description: "Optional 0x spender address" },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_pool_liquidity",
    description:
      "Inspect DEX pool TVL, 24h volume, and deterministic $1k/$10k/$50k slippage depth via DexScreener (or pass sample=true).",
    annotations: {
      title: "DEX Pool Liquidity & Slippage Depth",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string" },
        token: { type: "string", description: "Token symbol (AERO, VIRTUAL) or 0x address" },
        sample: { type: "boolean" },
      },
    },
  },
  {
    name: "get_swap_quote_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live 3-aggregator DEX swap quote with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid DEX Swap Quote (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string" },
        tokenIn: { type: "string" },
        tokenOut: { type: "string" },
        amount: { type: "string" },
      },
    },
  },
  {
    name: "build_swap_calldata_paid",
    description:
      "Paid x402 endpoint ($0.004 Base USDC): executable slippage-guarded swap calldata + approve builder.",
    annotations: {
      title: "Paid DEX Calldata Builder (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string" },
        tokenIn: { type: "string" },
        tokenOut: { type: "string" },
        amount: { type: "string" },
        sender: { type: "string" },
        recipient: { type: "string" },
        slippageBps: { type: "integer", minimum: 1, maximum: 500 },
      },
    },
  },
  {
    name: "get_token_supply_paid",
    description:
      "Paid x402 endpoint ($0.001 Base USDC): live ERC-20/721 totalSupply(), decimals & allowance oracle.",
    annotations: {
      title: "Paid Token Supply RPC Oracle (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string" },
        contract: { type: "string" },
        holder: { type: "string" },
        spender: { type: "string" },
      },
    },
  },
  {
    name: "get_pool_liquidity_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): DexScreener pool TVL & $1k-$50k slippage depth.",
    annotations: {
      title: "Paid Pool Liquidity Oracle (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        chain: { type: "string" },
        token: { type: "string" },
      },
    },
  },
];

function okTool(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function errTool(message) {
  return { isError: true, content: [{ type: "text", text: message }] };
}

export async function handleMcpRequest(rpc, { baseUrl = "https://swappulse.psyverse.fun", headers = {}, fetchFn = fetch } = {}) {
  const { id, method, params } = rpc || {};

  if (method === "notifications/initialized") {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      },
    };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };
  }

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};
    const meta = params?._meta || null;

    try {
      if (name === "get_swap_quote") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okTool(getSampleQuote()) };
        const p = { chain: args.chain || "base", tokenIn: args.tokenIn || "WETH", tokenOut: args.tokenOut || "USDC", amount: args.amount || "1" };
        const err = validateSwapParams(p);
        if (err) return { jsonrpc: "2.0", id, result: errTool(err) };
        return { jsonrpc: "2.0", id, result: okTool(await fetchSwapQuote(p, fetchFn)) };
      }

      if (name === "build_swap_calldata") {
        if (args.sample || !args.sender) return { jsonrpc: "2.0", id, result: okTool(getSampleCalldata()) };
        const p = {
          chain: args.chain || "base",
          tokenIn: args.tokenIn || "WETH",
          tokenOut: args.tokenOut || "USDC",
          amount: args.amount || "0.1",
          sender: args.sender,
          recipient: args.recipient,
          slippageBps: args.slippageBps ?? 50,
        };
        const err = validateCalldataParams(p);
        if (err) return { jsonrpc: "2.0", id, result: errTool(err) };
        return { jsonrpc: "2.0", id, result: okTool(await fetchSwapCalldata(p, fetchFn)) };
      }

      if (name === "get_token_supply") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okTool(getSampleSupply()) };
        const p = {
          chain: args.chain || "base",
          contract: args.contract || "USDC",
          holder: args.holder || null,
          spender: args.spender || null,
        };
        const err = validateSupplyParams(p);
        if (err) return { jsonrpc: "2.0", id, result: errTool(err) };
        return { jsonrpc: "2.0", id, result: okTool(await fetchTokenSupply(p, fetchFn)) };
      }

      if (name === "get_pool_liquidity") {
        if (args.sample) return { jsonrpc: "2.0", id, result: okTool(getSampleLiquidity()) };
        const p = { chain: args.chain || "base", token: args.token || "AERO" };
        const err = validateLiquidityParams(p);
        if (err) return { jsonrpc: "2.0", id, result: errTool(err) };
        return { jsonrpc: "2.0", id, result: okTool(await fetchPoolLiquidity(p, fetchFn)) };
      }

      const paidConfig = {
        get_swap_quote_paid: {
          amountAtomic: PRICING.quoteAtomic,
          resourceUrl: `${baseUrl}/api/swap/quote`,
          description: "3-aggregator DEX swap quote ($0.002 Base USDC)",
          validate: () => validateSwapParams({ chain: args.chain || "base", tokenIn: args.tokenIn || "WETH", tokenOut: args.tokenOut || "USDC", amount: args.amount || "1" }),
          run: () => fetchSwapQuote({ chain: args.chain || "base", tokenIn: args.tokenIn || "WETH", tokenOut: args.tokenOut || "USDC", amount: args.amount || "1" }, fetchFn),
        },
        build_swap_calldata_paid: {
          amountAtomic: PRICING.calldataAtomic,
          resourceUrl: `${baseUrl}/api/swap/calldata`,
          description: "Executable swap calldata builder ($0.004 Base USDC)",
          validate: () => validateCalldataParams({ chain: args.chain || "base", tokenIn: args.tokenIn || "WETH", tokenOut: args.tokenOut || "USDC", amount: args.amount || "0.1", sender: args.sender, recipient: args.recipient, slippageBps: args.slippageBps ?? 50 }),
          run: () => fetchSwapCalldata({ chain: args.chain || "base", tokenIn: args.tokenIn || "WETH", tokenOut: args.tokenOut || "USDC", amount: args.amount || "0.1", sender: args.sender, recipient: args.recipient, slippageBps: args.slippageBps ?? 50 }, fetchFn),
        },
        get_token_supply_paid: {
          amountAtomic: PRICING.supplyAtomic,
          resourceUrl: `${baseUrl}/api/token/supply`,
          description: "ERC-20 / ERC-721 totalSupply() RPC oracle ($0.001 Base USDC)",
          validate: () => validateSupplyParams({ chain: args.chain || "base", contract: args.contract || "USDC", holder: args.holder, spender: args.spender }),
          run: () => fetchTokenSupply({ chain: args.chain || "base", contract: args.contract || "USDC", holder: args.holder, spender: args.spender }, fetchFn),
        },
        get_pool_liquidity_paid: {
          amountAtomic: PRICING.liquidityAtomic,
          resourceUrl: `${baseUrl}/api/pool/liquidity`,
          description: "DEX pool liquidity & slippage depth oracle ($0.002 Base USDC)",
          validate: () => validateLiquidityParams({ chain: args.chain || "base", token: args.token || "AERO" }),
          run: () => fetchPoolLiquidity({ chain: args.chain || "base", token: args.token || "AERO" }, fetchFn),
        },
      };

      if (paidConfig[name]) {
        const cfg = paidConfig[name];
        const paymentPayload = extractPaymentHeader(headers, meta);
        if (!paymentPayload) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [{
                type: "text",
                text: JSON.stringify(buildPaymentRequiredBody({
                  amountAtomic: cfg.amountAtomic,
                  resourceUrl: cfg.resourceUrl,
                  description: cfg.description,
                }), null, 2),
              }],
            },
          };
        }
        const err = cfg.validate();
        if (err) return { jsonrpc: "2.0", id, result: errTool(err) };
        const settled = await verifyAndSettleX402({
          paymentPayload,
          amountAtomic: cfg.amountAtomic,
          resourceUrl: cfg.resourceUrl,
          description: cfg.description,
        });
        if (!settled.ok) return { jsonrpc: "2.0", id, result: errTool(`x402 settlement failed: ${settled.reason}`) };
        const data = await cfg.run();
        return { jsonrpc: "2.0", id, result: okTool({ ...data, x402_settlement: settled.settlement }) };
      }

      return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } };
    } catch (err) {
      return { jsonrpc: "2.0", id, result: errTool(err.message || "Tool execution failed") };
    }
  }

  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unsupported method: ${method}` } };
}
