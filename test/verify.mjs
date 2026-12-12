import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { PAY_TO_ADDRESS } from "../src/config.js";
import {
  atomicToDecimal,
  decimalToAtomic,
  decodeAbiString,
  decodeAbiUint256,
  encodeApproveCalldata,
  fetchPoolLiquidity,
  fetchSwapCalldata,
  fetchSwapQuote,
  fetchTokenSupply,
  validateCalldataParams,
  validateSwapParams,
} from "../src/swapEngine.js";
import {
  buildZipBuffer,
  evaluateStablecoinReceipt,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "../src/txVerifier.js";
import { routeRequest } from "../src/router.js";

function encodeAbiStr(str) {
  const hex = Buffer.from(str, "utf8").toString("hex");
  const lenHex = Buffer.from(str, "utf8").length.toString(16).padStart(64, "0");
  const padded = hex.padEnd(Math.ceil(hex.length / 64) * 64 || 64, "0");
  return "0x" + "0000000000000000000000000000000000000000000000000000000000000020" + lenHex + padded;
}

function mockFetchFactory({ failKyberBuild = false } = {}) {
  return async (url, opts = {}) => {
    const u = String(url);
    if (u.includes("kyberswap.com") && u.includes("/routes")) {
      return new Response(
        JSON.stringify({
          code: 0,
          data: {
            routerAddress: "0x6131B5fae19EA4f9D964eAc0408E4408b66337b5",
            routeSummary: {
              amountOut: "1465000000",
              amountInUsd: "1463.5",
              amountOutUsd: "1465.0",
              gasUsd: "0.0041",
            },
          },
        }),
        { status: 200 }
      );
    }
    if (u.includes("kyberswap.com") && u.includes("/route/build")) {
      if (failKyberBuild) return new Response(JSON.stringify({ code: 500 }), { status: 500 });
      return new Response(
        JSON.stringify({
          code: 0,
          data: {
            routerAddress: "0x6131B5fae19EA4f9D964eAc0408E4408b66337b5",
            data: "0xdeadbeef01",
            transactionValue: "0",
            gas: "180000",
            gasUsd: "0.0041",
            amountOut: "146500000",
          },
        }),
        { status: 200 }
      );
    }
    if (u.includes("openocean.finance") && u.includes("/quote")) {
      return new Response(
        JSON.stringify({
          code: 200,
          data: { outAmount: "1463000000", estimatedGas: "190000" },
        }),
        { status: 200 }
      );
    }
    if (u.includes("openocean.finance") && u.includes("/swap_quote")) {
      return new Response(
        JSON.stringify({
          code: 200,
          data: {
            to: "0x6352a56caadC4F1E25CD6c75970Fa768A3304e64",
            data: "0x90411a3200",
            value: "0",
            outAmount: "146300000",
            minOutAmount: "145568500",
            estimatedGas: 190000,
          },
        }),
        { status: 200 }
      );
    }
    if (u.includes("paraswap.io")) {
      return new Response(
        JSON.stringify({
          priceRoute: {
            destAmount: "1462000000",
            srcUSD: "1463.5",
            destUSD: "1462.0",
            gasCostUSD: "0.0052",
            tokenTransferProxy: "0x216B4B4Ba9F3e719726886d34a177484278Bfcae",
          },
        }),
        { status: 200 }
      );
    }
    if (u.includes("dexscreener.com")) {
      return new Response(
        JSON.stringify({
          pairs: [
            {
              chainId: "base",
              dexId: "aerodrome",
              pairAddress: "0x1111111111111111111111111111111111111111",
              baseToken: { symbol: "AERO" },
              quoteToken: { symbol: "USDC" },
              priceUsd: "0.95",
              liquidity: { usd: 2000000 },
              volume: { h24: 1000000 },
              fdv: 500000000,
              txns: { h24: { buys: 500, sells: 450 } },
            },
          ],
        }),
        { status: 200 }
      );
    }
    if (opts.method === "POST") {
      const body = JSON.parse(opts.body || "{}");
      if (body.method === "eth_call") {
        const data = body.params?.[0]?.data || "";
        if (data === "0x18160ddd") return new Response(JSON.stringify({ result: "0x" + (1000000n * 10n ** 6n).toString(16).padStart(64, "0") }), { status: 200 });
        if (data === "0x313ce567") return new Response(JSON.stringify({ result: "0x" + (6).toString(16).padStart(64, "0") }), { status: 200 });
        if (data === "0x95d89b41") return new Response(JSON.stringify({ result: encodeAbiStr("USDC") }), { status: 200 });
        if (data === "0x06fdde03") return new Response(JSON.stringify({ result: encodeAbiStr("USD Coin") }), { status: 200 });
        if (data.startsWith("0x01ffc9a7")) return new Response(JSON.stringify({ result: "0x" + "0".repeat(64) }), { status: 200 });
        if (data.startsWith("0x70a08231")) return new Response(JSON.stringify({ result: "0x" + (250n * 10n ** 6n).toString(16).padStart(64, "0") }), { status: 200 });
        if (data.startsWith("0xdd62ed3e")) return new Response(JSON.stringify({ result: "0x" + (50n * 10n ** 6n).toString(16).padStart(64, "0") }), { status: 200 });
      }
      if (body.method === "eth_getTransactionReceipt") {
        const pad = (addr) => "0x" + addr.toLowerCase().replace(/^0x/, "").padStart(64, "0");
        return new Response(
          JSON.stringify({
            result: {
              status: "0x1",
              from: "0x1111111111111111111111111111111111111111",
              logs: [
                {
                  address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
                  topics: [
                    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
                    pad("0x1111111111111111111111111111111111111111"),
                    pad(PAY_TO_ADDRESS),
                  ],
                  data: "0x" + (19_000_000n).toString(16).padStart(64, "0"),
                },
              ],
            },
          }),
          { status: 200 }
        );
      }
    }
    return new Response("{}", { status: 404 });
  };
}

// 1. Engine & math tests
assert.equal(decimalToAtomic("1.5", 6), "1500000");
assert.equal(atomicToDecimal("1500000", 6), "1.5");
assert.equal(decodeAbiUint256("0x" + (42n).toString(16).padStart(64, "0")), "42");
assert.equal(decodeAbiString(encodeAbiStr("SwapPulse")), "SwapPulse");
assert.ok(encodeApproveCalldata("0x6131B5fae19EA4f9D964eAc0408E4408b66337b5", "1000").startsWith("0x095ea7b3"));
assert.ok(validateSwapParams({ chain: "base", tokenIn: "WETH", tokenOut: "WETH", amount: "1" }));
assert.ok(validateCalldataParams({ chain: "base", tokenIn: "WETH", tokenOut: "USDC", amount: "1", sender: "bad" }));

const mockFetch = mockFetchFactory();
const quote = await fetchSwapQuote({ chain: "base", tokenIn: "WETH", tokenOut: "USDC", amount: "1" }, mockFetch);
assert.equal(quote.venuesResponded, 3);
assert.equal(quote.bestQuote.venue, "kyberswap");
assert.equal(quote.bestQuote.amountOut, 1465);
assert.ok(quote.spreadVsRunnerUpBps > 0);
assert.ok(quote.auditReceipt);

const calldata = await fetchSwapCalldata(
  { chain: "base", tokenIn: "WETH", tokenOut: "USDC", amount: "0.1", sender: PAY_TO_ADDRESS, slippageBps: 50 },
  mockFetch
);
assert.equal(calldata.transaction.aggregator, "kyberswap");
assert.equal(calldata.transaction.data, "0xdeadbeef01");
assert.ok(calldata.approveCalldata.data.startsWith("0x095ea7b3"));

const calldataFallback = await fetchSwapCalldata(
  { chain: "base", tokenIn: "WETH", tokenOut: "USDC", amount: "0.1", sender: PAY_TO_ADDRESS, slippageBps: 50 },
  mockFetchFactory({ failKyberBuild: true })
);
assert.equal(calldataFallback.transaction.aggregator, "openocean");

const supply = await fetchTokenSupply(
  { chain: "base", contract: "USDC", holder: PAY_TO_ADDRESS, spender: "0x6131B5fae19EA4f9D964eAc0408E4408b66337b5" },
  mockFetch
);
assert.equal(supply.totalSupplyFormatted, "1000000");
assert.equal(supply.holderBalanceFormatted, "250");
assert.equal(supply.allowanceFormatted, "50");

const liq = await fetchPoolLiquidity({ chain: "base", token: "AERO" }, mockFetch);
assert.equal(liq.totalLiquidityUsd, 2000000);
assert.equal(liq.estimatedSlippagePct.usd10k, 0.25);
console.log("PASS 1: SwapPulse quote, calldata + fallback, RPC totalSupply & liquidity engine");

// 2. ZIP integrity & 5-chain USDC/USDT verification
const manifest = getKitManifest();
assert.equal(manifest.totalFiles, 7);
const zipBuf = buildZipBuffer();
const tmpZip = path.join(os.tmpdir(), `swappulse-test-${Date.now()}.zip`);
fs.writeFileSync(tmpZip, zipBuf);
execFileSync("python3", ["-c", `import zipfile, sys; z = zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; assert len(z.namelist()) == 7`, tmpZip]);
fs.unlinkSync(tmpZip);

const verifyRes = await verifyOnChainStablecoinOrder({
  chain: "arbitrum",
  txHash: "0x" + "a".repeat(64),
  fetchFn: mockFetch,
});
assert.equal(verifyRes.status, 200);
assert.equal(verifyRes.verified, true);
assert.equal(verifyRes.tokenSymbol, "USDT");
assert.equal(verifyKitToken(verifyRes.orderToken).valid, true);
assert.equal(evaluateStablecoinReceipt({ receipt: { status: "0x0", logs: [] }, chainKey: "base" }).verified, false);
console.log("PASS 2: ZIP integrity (Python zipfile.testzip) & 5-chain USDC/USDT tx verification");

// 3. HTTP router, HEAD, 402-first, OpenAPI, x402.json, mcp.json & MCP annotations
const srv = http.createServer((req, res) => routeRequest(req, res, { fetchFn: mockFetch }));
await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
const { port } = srv.address();
const base = `http://127.0.0.1:${port}`;

try {
  for (const p of ["/", "/sitemap.xml", "/robots.txt", "/llms.txt", "/openapi.json", "/.well-known/x402.json", "/.well-known/mcp.json", "/api/health", "/api/sample/quote", "/badge.svg", "/guides/base-dex-swap-quote-calldata-api"]) {
    const r = await fetch(`${base}${p}`);
    assert.equal(r.status, 200, `GET ${p} failed`);
  }
  const headHome = await fetch(`${base}/`, { method: "HEAD" });
  assert.equal(headHome.status, 200);

  for (const paid of ["/api/swap/quote", "/api/swap/calldata", "/api/token/supply", "/api/pool/liquidity"]) {
    const rg = await fetch(`${base}${paid}`);
    assert.equal(rg.status, 402, `GET ${paid} must return 402`);
    assert.ok(rg.headers.get("payment-required"), `GET ${paid} missing PAYMENT-REQUIRED`);
    const rp = await fetch(`${base}${paid}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    assert.equal(rp.status, 402, `POST ${paid} must return 402`);
  }

  const x402Json = await (await fetch(`${base}/.well-known/x402.json`)).json();
  assert.equal(x402Json.resources.length, 4);
  const spec = await (await fetch(`${base}/openapi.json`)).json();
  assert.ok(spec.info["x-guidance"]);
  assert.deepEqual(spec.paths["/mcp"].post.security, []);

  const mcpList = await (await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  })).json();
  assert.equal(mcpList.result.tools.length, 8);
  for (const t of mcpList.result.tools) {
    assert.equal(t.annotations.readOnlyHint, true);
  }
  console.log("PASS 3: HTTP router, HEAD, dual GET/POST 402-first, discovery & MCP annotations");
} finally {
  srv.close();
}

// 4. stdio MCP roundtrip
const cliPath = path.resolve(process.cwd(), "bin/cli.mjs");
const stdioRes = spawnSync(process.execPath, [cliPath, "--stdio"], {
  input: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "get_swap_quote", arguments: { sample: true } } }) + "\n",
  encoding: "utf8",
});
assert.equal(stdioRes.status, 0);
const parsed = JSON.parse(stdioRes.stdout.trim());
assert.equal(parsed.id, 9);
assert.ok(parsed.result.content[0].text.includes("kyberswap"));
console.log("PASS 4: stdio MCP roundtrip verified");
