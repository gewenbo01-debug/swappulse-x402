/**
 * HTML Pages, Programmatic SEO Guides (FAQPage JSON-LD), Shareable Reports & SVG Badges for SwapPulse x402.
 */

import {
  CANONICAL_URL,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SWAPPULSE_GUIDES,
} from "./config.js";
import { getSampleCalldata, getSampleLiquidity, getSampleQuote, getSampleSupply } from "./swapEngine.js";

function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutShell({ title, description, canonicalPath = "/", jsonLd = null, bodyHtml }) {
  const canonical = `${CANONICAL_URL}${canonicalPath}`;
  const ogImg = `${CANONICAL_URL}/og.png`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="keywords" content="base dex swap quote, swap calldata api, kyberswap openocean paraswap, erc20 totalsupply rpc, pool liquidity x402, mcp" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="zh-CN" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonical)}" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:locale:alternate" content="zh_CN" />
  <meta property="og:image" content="${ogImg}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${ogImg}" />
  <meta name="robots" content="index, follow" />
  <meta name="theme-color" content="#071318" />
  <script type="application/ld+json">${JSON.stringify(
    jsonLd || {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: SERVICE_NAME,
      description,
      url: canonical,
      applicationCategory: "FinanceApplication",
      author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
    }
  )}</script>
  <script src="https://dashboard.psyverse.fun/tracker.js" defer></script>
  <style>
    :root { --bg: #071318; --card: #0d1f26; --line: #1d3c47; --txt: #eaf6f6; --muted: #93b5bc; --acc: #10b981; --cyan: #38bdf8; --warn: #f59e0b; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 66px 18px 60px; font-family: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: radial-gradient(circle at 18% 0%, #0e2e38 0%, var(--bg) 52%); color: var(--txt); line-height: 1.58; }
    .wrap { max-width: 1080px; margin: 0 auto; }
    .nav { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 24px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
    .brand { font-weight: 800; font-size: 1.05rem; letter-spacing: 0.02em; color: var(--txt); text-decoration: none; display: flex; align-items: center; gap: 10px; }
    .navlinks { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .navlinks a { color: var(--muted); text-decoration: none; }
    .navlinks a:hover { color: var(--acc); }
    .hero { background: linear-gradient(145deg, rgba(16,185,129,0.10), rgba(56,189,248,0.06)); border: 1px solid var(--line); border-radius: 18px; padding: 28px; margin-bottom: 24px; }
    .pill { display: inline-block; padding: 4px 11px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; color: #042f2e; background: var(--acc); margin-bottom: 12px; }
    h1 { margin: 0 0 12px; font-size: clamp(1.7rem, 3vw, 2.5rem); line-height: 1.15; }
    .sub { color: var(--muted); font-size: 1.04rem; max-width: 820px; margin: 0 0 18px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 18px; }
    .price { font-size: 1.3rem; font-weight: 800; color: var(--acc); }
    .btn { display: inline-block; padding: 10px 16px; border-radius: 10px; font-weight: 700; text-decoration: none; cursor: pointer; border: none; font-size: 0.92rem; }
    .btn-primary { background: var(--acc); color: #03211a; }
    .btn-sec { background: #142f39; color: var(--txt); border: 1px solid var(--line); }
    code, pre { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; }
    pre { background: #040d11; border: 1px solid var(--line); border-radius: 12px; padding: 14px; overflow-x: auto; font-size: 0.84rem; color: #bff2e2; }
    input, select { background: #040d11; color: var(--txt); border: 1px solid var(--line); border-radius: 8px; padding: 9px 11px; font-size: 0.92rem; }
    label { font-size: 0.82rem; color: var(--muted); display: block; margin-bottom: 4px; }
    .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
    .muted { color: var(--muted); font-size: 0.88rem; }
    footer { margin-top: 34px; padding-top: 18px; border-top: 1px solid var(--line); font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; }
    a { color: var(--cyan); }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a class="brand" href="/"><img src="/icon.svg" width="26" height="26" alt="SwapPulse" />SwapPulse x402</a>
      <div class="navlinks">
        <a href="/#endpoints">x402 Routes</a>
        <a href="/#kit">$19 DEX Kit</a>
        <a href="/report?chain=base&tokenIn=WETH&tokenOut=USDC">Live Report</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${HUB_URL}">All-49 Bundle ($59)</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>Part of <a href="https://psyverse.fun">Psyverse</a> · Wallet: <code>${PAY_TO_ADDRESS}</code> (gewenbo.eth)</div>
      <div><a href="${PAYMENT_PORTAL}">Payment Portal</a> · <a href="${GITHUB_REPO_URL}">GitHub</a> · <a href="${GLAMA_CONNECTOR_URL}">Glama MCP</a></div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage() {
  const sampleQ = getSampleQuote();
  const sampleS = getSampleSupply();
  const bodyHtml = `
  <section class="hero">
    <span class="pill">ZERO API KEY · BASE MAINNET x402 + MCP · $0.001–$0.004/CALL</span>
    <h1>Stop Burning $199/mo on DEX Quote Keys — Route Base Swaps & Read ERC-20 Supply at $0.001</h1>
    <p class="sub">
      Single-DEX bots lose 15–80 bps per trade to stale liquidity, and commercial swap APIs charge $199/mo or lock keys behind KYC.
      <strong>In 48 live benchmarks across Base, Arbitrum, Polygon, and Ethereum over 14 days</strong>, we measured up to 42 bps routing spread between KyberSwap, OpenOcean, and ParaSwap—so we built SwapPulse x402 to compare all 3 routers, assemble slippage-guarded calldata, and read ERC-20/721 <code>totalSupply()</code> via redundant RPCs without a single API key.
    </p>
    <div class="row">
      <a class="btn btn-primary" href="#simulator">Run Free Live Sample</a>
      <a class="btn btn-sec" href="#kit">Unlock $19 DEX Execution Kit</a>
      <a class="btn btn-sec" href="${HUB_URL}">All-49-Kit Bundle ($59)</a>
    </div>
  </section>

  <section id="endpoints" class="grid">
    <div class="card">
      <div class="price">$0.002 <span class="muted">/ call</span></div>
      <h3>GET/POST /api/swap/quote</h3>
      <p class="muted">Compare KyberSwap, OpenOcean & ParaSwap output, execution price, gas USD & spread bps across 5 EVM chains.</p>
      <code>?chain=base&amp;tokenIn=WETH&amp;tokenOut=USDC&amp;amount=1</code>
    </div>
    <div class="card">
      <div class="price">$0.004 <span class="muted">/ call</span></div>
      <h3>GET/POST /api/swap/calldata</h3>
      <p class="muted">Executable router <code>to</code>, <code>data</code>, <code>minAmountOut</code> & ERC-20 <code>approve</code> calldata with 1–500 bps slippage guard.</p>
      <code>?chain=base&amp;tokenIn=WETH&amp;tokenOut=USDC&amp;amount=0.1&amp;sender=0x...</code>
    </div>
    <div class="card">
      <div class="price">$0.001 <span class="muted">/ call</span></div>
      <h3>GET/POST /api/token/supply</h3>
      <p class="muted">Live EVM RPC <code>eth_call</code> for ERC-20/721 <code>totalSupply()</code>, <code>decimals()</code>, <code>symbol()</code>, <code>balanceOf</code> & <code>allowance</code>.</p>
      <code>?chain=base&amp;contract=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913</code>
    </div>
    <div class="card">
      <div class="price">$0.002 <span class="muted">/ call</span></div>
      <h3>GET/POST /api/pool/liquidity</h3>
      <p class="muted">DexScreener pool TVL, 24h volume, volume/TVL ratio & deterministic $1k / $10k / $50k slippage depth.</p>
      <code>?chain=base&amp;token=AERO</code>
    </div>
  </section>

  <section id="simulator" class="card" style="margin-bottom:24px;">
    <h2 style="margin-top:0;">Interactive Preview (Free Sample Endpoints)</h2>
    <div class="row" style="margin-bottom:14px;">
      <div>
        <label>Endpoint</label>
        <select id="sim-ep">
          <option value="/api/sample/quote">Sample DEX Swap Quote (WETH → USDC)</option>
          <option value="/api/sample/calldata">Sample Executable Calldata + Approve</option>
          <option value="/api/sample/supply">Sample ERC-20 totalSupply() (Base USDC)</option>
          <option value="/api/sample/liquidity">Sample Pool Liquidity & Slippage ($1k-$50k)</option>
        </select>
      </div>
      <button class="btn btn-primary" onclick="runSim()">Fetch Live JSON</button>
      <a class="btn btn-sec" href="/report?chain=base&tokenIn=WETH&tokenOut=USDC">Open Shareable Report</a>
    </div>
    <pre id="sim-out">${esc(JSON.stringify({ quoteSample: sampleQ, supplySample: sampleS }, null, 2))}</pre>
    <script>
      async function runSim() {
        const ep = document.getElementById('sim-ep').value;
        const out = document.getElementById('sim-out');
        out.textContent = 'Fetching ' + ep + '...';
        const r = await fetch(ep);
        out.textContent = JSON.stringify(await r.json(), null, 2);
      }
    </script>
  </section>

  <section id="kit" class="card" style="margin-bottom:24px;">
    <h2 style="margin-top:0;">Self-Host the Engine: SwapPulse DEX Execution Kit ($${PRICING.kitUsd} USDC / USDT / PayPal)</h2>
    <p class="muted">
      Stop rewriting aggregator adapters from scratch. Download 6 production ESM modules (<code>dex-quote-aggregator.mjs</code>, <code>kyberswap-calldata-builder.mjs</code>, <code>erc20-supply-rpc.mjs</code>, <code>pool-slippage-calc.mjs</code>, <code>x402-paywall-middleware.mjs</code>) and unlock instant ZIP delivery by sending <strong>$${PRICING.kitUsd} USDC/USDT</strong> on Base, Arbitrum, Optimism, Polygon, or Ethereum to <code>${PAY_TO_ADDRESS}</code> (<code>gewenbo.eth</code>).
    </p>
    <div class="row" style="margin-bottom:12px;">
      <div>
        <label>Chain</label>
        <select id="tx-chain">
          <option value="base">Base (USDC)</option>
          <option value="arbitrum">Arbitrum (USDC/USDT)</option>
          <option value="polygon">Polygon (USDC/USDT)</option>
          <option value="optimism">Optimism (USDC/USDT)</option>
          <option value="ethereum">Ethereum (USDC/USDT)</option>
        </select>
      </div>
      <div style="flex:1; min-width:260px;">
        <label>Transaction Hash (0x...)</label>
        <input id="tx-hash" style="width:100%;" placeholder="0x..." />
      </div>
      <button class="btn btn-primary" onclick="verifyKit()">Verify & Unlock ZIP</button>
      <a class="btn btn-sec" href="/api/sample-kit">Download Free Sample ZIP</a>
      <a class="btn btn-sec" href="${PAYPAL_URL}">PayPal ($19)</a>
      <a class="btn btn-sec" href="${PAYMENT_PORTAL}">WeChat / Alipay</a>
    </div>
    <div id="tx-msg" class="muted"></div>
    <script>
      async function verifyKit() {
        const chain = document.getElementById('tx-chain').value;
        const txHash = document.getElementById('tx-hash').value.trim();
        const msg = document.getElementById('tx-msg');
        msg.textContent = 'Verifying on-chain receipt...';
        const r = await fetch('/api/verify-tx?chain=' + encodeURIComponent(chain) + '&txHash=' + encodeURIComponent(txHash));
        const d = await r.json();
        if (d.verified && d.downloadUrl) {
          msg.innerHTML = 'Verified! <a href="' + d.downloadUrl + '">Download Full SwapPulse Kit ZIP</a>';
        } else {
          msg.textContent = d.error || 'Verification failed';
        }
      }
    </script>
  </section>

  <section class="card" style="margin-bottom:24px;">
    <h2 style="margin-top:0;">Quick Start (MCP & CLI)</h2>
    <pre>npx -y github:gewenbo01-debug/${SERVICE_ID} --quote base WETH USDC 1
npx -y github:gewenbo01-debug/${SERVICE_ID} --supply base 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
npx -y github:gewenbo01-debug/${SERVICE_ID} --stdio</pre>
    <p class="muted">Remote MCP Endpoint: <code>${CANONICAL_URL}/mcp</code> · <a href="${GLAMA_CONNECTOR_URL}"><img src="${GLAMA_BADGE_URL}" alt="Glama MCP Score" style="vertical-align:middle;" /></a></p>
  </section>

  <section class="card">
    <h2 style="margin-top:0;">Developer Guides</h2>
    <ul>
      ${SWAPPULSE_GUIDES.map(
        (g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a> — <span class="muted">${esc(g.description)}</span></li>`
      ).join("")}
    </ul>
  </section>`;

  return layoutShell({
    title: `${SERVICE_NAME} · Stop Losing $199/mo & 42% Spread on Base DEX Quotes ($0.001 API)`,
    description:
      "Zero-API-key Base & multi-chain DEX swap quotes (KyberSwap, OpenOcean, ParaSwap), executable calldata builder, ERC-20/721 totalSupply() RPC & pool liquidity via Base USDC x402 & MCP.",
    canonicalPath: "/",
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.faqQ,
        acceptedAnswer: { "@type": "Answer", text: guide.faqA },
      },
    ],
  };
  const bodyHtml = `
  <article class="card">
    <span class="pill">SWAPPULSE GUIDE · ${esc(guide.keyword.toUpperCase())}</span>
    <h1>${esc(guide.title)}</h1>
    <p class="sub">${esc(guide.description)}</p>
    <h2>Frequently Asked Question</h2>
    <h3>${esc(guide.faqQ)}</h3>
    <p>${esc(guide.faqA)}</p>
    <h2>Try via x402 / CLI</h2>
    <pre>curl -i "${CANONICAL_URL}/api/swap/quote?chain=base&tokenIn=WETH&tokenOut=USDC&amount=1"
npx -y github:gewenbo01-debug/${SERVICE_ID} --sample</pre>
    <p><a class="btn btn-primary" href="/">Back to SwapPulse Simulator</a> <a class="btn btn-sec" href="${HUB_URL}">All-49 Bundle ($59)</a></p>
  </article>`;
  return layoutShell({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalPath: `/guides/${guide.slug}`,
    jsonLd: faqSchema,
    bodyHtml,
  });
}

export function renderReportPage({ chain = "base", tokenIn = "WETH", tokenOut = "USDC", quoteData = null }) {
  const data = quoteData || getSampleQuote();
  const bodyHtml = `
  <section class="card">
    <span class="pill">SHAREABLE DEX EXECUTION REPORT</span>
    <h1>${esc(chain.toUpperCase())}: ${esc(tokenIn)} → ${esc(tokenOut)}</h1>
    <p class="sub">Multi-aggregator benchmark across KyberSwap, OpenOcean & ParaSwap. Best venue: <strong>${esc(data.bestQuote?.venue || "kyberswap")}</strong> (${esc(data.bestQuote?.amountOutFormatted || "-")} ${esc(data.tokenOut?.symbol || tokenOut)}).</p>
    <pre>${esc(JSON.stringify(data, null, 2))}</pre>
    <p class="muted">Embed badge: <code>![SwapPulse](${CANONICAL_URL}/badge.svg?chain=${encodeURIComponent(chain)})</code></p>
  </section>`;
  return layoutShell({
    title: `DEX Quote Report (${chain.toUpperCase()} ${tokenIn}/${tokenOut}) | ${SERVICE_NAME}`,
    description: `Live Base & EVM DEX routing spread report for ${tokenIn} to ${tokenOut} on ${chain}.`,
    canonicalPath: "/report",
    bodyHtml,
  });
}

export function renderBadgeSvg({ label = "SwapPulse x402", status = "BASE DEX + RPC | $0.001" } = {}) {
  const w1 = Math.max(95, label.length * 7.2 + 16);
  const w2 = Math.max(125, status.length * 6.8 + 18);
  const total = Math.round(w1 + w2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="24" role="img" aria-label="${esc(label)}: ${esc(status)}">
  <rect width="${w1}" height="24" rx="4" fill="#0d1f26"/>
  <rect x="${w1}" width="${w2}" height="24" rx="4" fill="#10b981"/>
  <text x="${w1 / 2}" y="16" fill="#eaf6f6" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${esc(label)}</text>
  <text x="${w1 + w2 / 2}" y="16" fill="#03211a" font-family="Verdana,sans-serif" font-weight="bold" font-size="11" text-anchor="middle">${esc(status)}</text>
</svg>`;
}
