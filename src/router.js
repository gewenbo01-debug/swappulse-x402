/**
 * Shared HTTP router for Vercel Serverless (api/index.js) and local Node server (server.js).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CANONICAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
  SWAPPULSE_GUIDES,
} from "./config.js";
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
import { buildLlmsTxt, buildMcpManifest, buildOpenApiSpec, buildX402Catalog } from "./discovery.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildCompactPaymentHeader,
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendRaw(req, res, statusCode, body, headers = {}) {
  res.writeHead(statusCode, corsHeaders(headers));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

function sendJson(req, res, statusCode, data, extraHeaders = {}) {
  sendRaw(req, res, statusCode, JSON.stringify(data, null, 2), {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
}

function sendHtml(req, res, statusCode, html) {
  sendRaw(req, res, statusCode, html, {
    "Content-Type": "text/html; charset=utf-8",
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  if (host.includes("swappulse.psyverse.fun")) return CANONICAL_URL;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function handlePaidX402Route({
  req,
  res,
  baseUrl,
  amountAtomic,
  description,
  bazaarMeta,
  validateInput,
  runner,
}) {
  const resourceUrl = `${baseUrl}${new URL(req.url, baseUrl).pathname}`;
  const paymentPayload = extractPaymentHeader(req.headers);

  if (!paymentPayload) {
    const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta });
    const encoded = encodeBase64Json(body);
    return sendJson(req, res, 402, body, {
      "PAYMENT-REQUIRED": encoded.length <= 8192 ? encoded : buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }),
    });
  }

  const inputError = validateInput ? validateInput() : null;
  if (inputError) {
    return sendJson(req, res, 400, { error: inputError });
  }

  let settled;
  try {
    settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
  } catch (err) {
    return sendJson(req, res, 400, { error: err?.message || "Invalid request parameters" });
  }

  if (!settled.ok) {
    const body = {
      ...buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta }),
      verificationFailedReason: settled.reason,
    };
    const encoded = encodeBase64Json(body);
    return sendJson(req, res, 402, body, {
      "PAYMENT-REQUIRED": encoded.length <= 8192 ? encoded : buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }),
    });
  }

  const result = await runner();
  const receiptHeader = encodeBase64Json({ success: true, payer: settled.payer, settlement: settled.settlement });
  return sendJson(
    req,
    res,
    200,
    { ...result, x402_settlement: settled.settlement },
    { "PAYMENT-RESPONSE": receiptHeader, "X-PAYMENT-RESPONSE": receiptHeader }
  );
}

export async function routeRequest(req, res, { fetchFn = fetch } = {}) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  const baseUrl = getBaseUrl(req);
  const urlObj = new URL(req.url || "/", baseUrl);
  const pathname = urlObj.pathname;
  const sp = urlObj.searchParams;

  if (pathname === "/icon.svg") {
    const svg = fs.readFileSync(path.join(PUBLIC_DIR, "icon.svg"));
    return sendRaw(req, res, 200, svg, { "Content-Type": "image/svg+xml; charset=utf-8" });
  }

  if (pathname === "/og.png") {
    const ogPath = path.join(PUBLIC_DIR, "og.png");
    if (fs.existsSync(ogPath)) {
      return sendRaw(req, res, 200, fs.readFileSync(ogPath), { "Content-Type": "image/png" });
    }
    return sendJson(req, res, 404, { error: "og.png not generated yet" });
  }

  if (pathname === "/robots.txt") {
    return sendRaw(req, res, 200, `User-agent: *\nAllow: /\nSitemap: ${CANONICAL_URL}/sitemap.xml\n`, {
      "Content-Type": "text/plain; charset=utf-8",
    });
  }

  if (pathname === "/sitemap.xml") {
    const urls = ["/", "/report", ...SWAPPULSE_GUIDES.map((g) => `/guides/${g.slug}`)];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${CANONICAL_URL}${u}</loc></url>`)
      .join("\n")}\n</urlset>\n`;
    return sendRaw(req, res, 200, xml, { "Content-Type": "application/xml; charset=utf-8" });
  }

  if (pathname === "/llms.txt") {
    return sendRaw(req, res, 200, buildLlmsTxt(baseUrl), { "Content-Type": "text/plain; charset=utf-8" });
  }

  if (pathname === "/.well-known/x402.json" || pathname === "/.well-known/x402") {
    return sendJson(req, res, 200, buildX402Catalog(baseUrl));
  }

  if (pathname === "/.well-known/mcp.json") {
    return sendJson(req, res, 200, buildMcpManifest(baseUrl));
  }

  if (pathname === "/openapi.json") {
    return sendJson(req, res, 200, buildOpenApiSpec(baseUrl));
  }

  if (pathname === "/api/health") {
    return sendJson(req, res, 200, {
      ok: true,
      service: SERVICE_ID,
      name: SERVICE_NAME,
      version: SERVICE_VERSION,
      payTo: PAY_TO_ADDRESS,
      network: "eip155:8453",
      kitPriceUsd: PRICING.kitUsd,
    });
  }

  if (pathname === "/api/kit-manifest") {
    return sendJson(req, res, 200, getKitManifest());
  }

  if (pathname === "/api/sample-kit") {
    return sendRaw(req, res, 200, buildSampleZipBuffer(), {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="swappulse-sample-kit.zip"',
    });
  }

  if (pathname === "/api/verify-tx") {
    const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const chain = sp.get("chain") || body.chain || "base";
    const txHash = sp.get("txHash") || body.txHash || "";
    const out = await verifyOnChainStablecoinOrder({ chain, txHash, fetchFn });
    return sendJson(req, res, out.status, out);
  }

  if (pathname === "/api/download-kit") {
    const token = sp.get("token") || "";
    const check = verifyKitToken(token);
    if (!check.valid) return sendJson(req, res, 403, { error: check.reason });
    return sendRaw(req, res, 200, buildZipBuffer(), {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="swappulse-dex-kit-v1.0.zip"',
    });
  }

  if (pathname === "/api/sample/quote") {
    return sendJson(req, res, 200, getSampleQuote());
  }
  if (pathname === "/api/sample/calldata") {
    return sendJson(req, res, 200, getSampleCalldata());
  }
  if (pathname === "/api/sample/supply") {
    return sendJson(req, res, 200, getSampleSupply());
  }
  if (pathname === "/api/sample/liquidity") {
    return sendJson(req, res, 200, getSampleLiquidity());
  }

  if (pathname === "/api/swap/quote" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
    const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const params = {
      chain: sp.get("chain") || body.chain || "base",
      tokenIn: sp.get("tokenIn") || body.tokenIn || "WETH",
      tokenOut: sp.get("tokenOut") || body.tokenOut || "USDC",
      amount: sp.get("amount") || body.amount || "1",
    };
    return handlePaidX402Route({
      req,
      res,
      baseUrl,
      amountAtomic: PRICING.quoteAtomic,
      description: "Live 3-aggregator Base & EVM DEX swap quote (KyberSwap/OpenOcean/ParaSwap)",
      bazaarMeta: {
        method: req.method === "POST" ? "POST" : "GET",
        ...(req.method === "POST" ? { bodyParams: params } : { queryParams: params }),
        outputExample: getSampleQuote(),
      },
      validateInput: () => validateSwapParams(params),
      runner: () => fetchSwapQuote(params, fetchFn),
    });
  }

  if (pathname === "/api/swap/calldata" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
    const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const params = {
      chain: sp.get("chain") || body.chain || "base",
      tokenIn: sp.get("tokenIn") || body.tokenIn || "WETH",
      tokenOut: sp.get("tokenOut") || body.tokenOut || "USDC",
      amount: sp.get("amount") || body.amount || "0.1",
      sender: sp.get("sender") || body.sender || "",
      recipient: sp.get("recipient") || body.recipient || undefined,
      slippageBps: sp.get("slippageBps") || body.slippageBps || 50,
    };
    return handlePaidX402Route({
      req,
      res,
      baseUrl,
      amountAtomic: PRICING.calldataAtomic,
      description: "Executable slippage-guarded Base & EVM DEX swap calldata + approve builder",
      bazaarMeta: {
        method: req.method === "POST" ? "POST" : "GET",
        ...(req.method === "POST" ? { bodyParams: params } : { queryParams: params }),
        outputExample: getSampleCalldata(),
      },
      validateInput: () => validateCalldataParams(params),
      runner: () => fetchSwapCalldata(params, fetchFn),
    });
  }

  if (pathname === "/api/token/supply" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
    const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const params = {
      chain: sp.get("chain") || body.chain || "base",
      contract: sp.get("contract") || body.contract || "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      holder: sp.get("holder") || body.holder || undefined,
      spender: sp.get("spender") || body.spender || undefined,
    };
    return handlePaidX402Route({
      req,
      res,
      baseUrl,
      amountAtomic: PRICING.supplyAtomic,
      description: "Live ERC-20 / ERC-721 totalSupply(), decimals & allowance via EVM RPC",
      bazaarMeta: {
        method: req.method === "POST" ? "POST" : "GET",
        ...(req.method === "POST"
          ? { bodyParams: { chain: params.chain, contract: params.contract } }
          : { queryParams: { chain: params.chain, contract: params.contract } }),
        outputExample: getSampleSupply(),
      },
      validateInput: () => validateSupplyParams(params),
      runner: () => fetchTokenSupply(params, fetchFn),
    });
  }

  if (pathname === "/api/pool/liquidity" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
    const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const params = {
      chain: sp.get("chain") || body.chain || "base",
      token: sp.get("token") || body.token || "AERO",
    };
    return handlePaidX402Route({
      req,
      res,
      baseUrl,
      amountAtomic: PRICING.liquidityAtomic,
      description: "DexScreener pool TVL, 24h volume & $1k-$50k slippage depth oracle",
      bazaarMeta: {
        method: req.method === "POST" ? "POST" : "GET",
        ...(req.method === "POST" ? { bodyParams: params } : { queryParams: params }),
        outputExample: getSampleLiquidity(),
      },
      validateInput: () => validateLiquidityParams(params),
      runner: () => fetchPoolLiquidity(params, fetchFn),
    });
  }

  if (pathname === "/mcp" && req.method === "POST") {
    try {
      const rpc = await readJsonBody(req);
      const out = await handleMcpRequest(rpc, { baseUrl, headers: req.headers, fetchFn });
      if (out === null) return sendRaw(req, res, 202, "");
      return sendJson(req, res, 200, out);
    } catch (err) {
      return sendJson(req, res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } });
    }
  }

  if (pathname === "/" && (req.method === "GET" || req.method === "HEAD")) {
    return sendHtml(req, res, 200, renderHomePage());
  }

  if (pathname === "/badge.svg" && (req.method === "GET" || req.method === "HEAD")) {
    const chain = (sp.get("chain") || "base").toUpperCase();
    return sendRaw(req, res, 200, renderBadgeSvg({ status: `${chain} DEX + RPC | $0.001` }), {
      "Content-Type": "image/svg+xml; charset=utf-8",
    });
  }

  if (pathname === "/report" && (req.method === "GET" || req.method === "HEAD")) {
    const chain = sp.get("chain") || "base";
    const tokenIn = sp.get("tokenIn") || "WETH";
    const tokenOut = sp.get("tokenOut") || "USDC";
    let quoteData = null;
    if (!validateSwapParams({ chain, tokenIn, tokenOut, amount: "1" })) {
      try {
        quoteData = await fetchSwapQuote({ chain, tokenIn, tokenOut, amount: "1" }, fetchFn);
      } catch {
        quoteData = null;
      }
    }
    return sendHtml(req, res, 200, renderReportPage({ chain, tokenIn, tokenOut, quoteData }));
  }

  if (pathname.startsWith("/guides/")) {
    const slug = pathname.replace("/guides/", "").replace(/\/+$/, "");
    const guide = SWAPPULSE_GUIDES.find((g) => g.slug === slug);
    if (guide) return sendHtml(req, res, 200, renderGuidePage(guide));
  }

  return sendJson(req, res, 404, { error: "Not found", path: pathname });
}
