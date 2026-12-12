/**
 * Zero-API-Key Base & EVM DEX Quote, Calldata Builder, ERC-20/721 Supply & Pool Liquidity Engine.
 */

import crypto from "node:crypto";
import { EVM_PAYMENT_CHAINS, KNOWN_TOKENS_BY_CHAIN } from "./config.js";

const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

function sha256(obj) {
  return crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}

export function normalizeChain(chainInput = "base") {
  const c = String(chainInput || "base").trim().toLowerCase();
  const aliases = {
    eth: "ethereum",
    mainnet: "ethereum",
    matic: "polygon",
    arb: "arbitrum",
    op: "optimism",
  };
  return aliases[c] || c;
}

export function validateChain(chainInput = "base") {
  const chain = normalizeChain(chainInput);
  if (!EVM_PAYMENT_CHAINS[chain]) {
    return `Unsupported chain '${chainInput}'. Supported: base, arbitrum, optimism, polygon, ethereum.`;
  }
  return null;
}

export function validateAddress(addr, label = "address") {
  if (!addr || !ADDRESS_RE.test(String(addr).trim())) {
    return `Invalid ${label}: must be a 40-hex 0x EVM address.`;
  }
  return null;
}

export function resolveTokenSpec(chainInput, tokenInput) {
  const chain = normalizeChain(chainInput);
  const raw = String(tokenInput || "").trim();
  if (!raw) return null;
  if (ADDRESS_RE.test(raw)) {
    const known = Object.values(KNOWN_TOKENS_BY_CHAIN[chain] || {}).find(
      (t) => t.address.toLowerCase() === raw.toLowerCase()
    );
    return {
      address: raw,
      decimals: known ? known.decimals : null,
      symbol: known ? known.symbol : null,
    };
  }
  const upper = raw.toUpperCase();
  const hit = KNOWN_TOKENS_BY_CHAIN[chain]?.[upper];
  return hit ? { ...hit } : null;
}

export function validateSwapParams({ chain = "base", tokenIn = "WETH", tokenOut = "USDC", amount = "1" }) {
  const chainErr = validateChain(chain);
  if (chainErr) return chainErr;
  const c = normalizeChain(chain);
  const inSpec = resolveTokenSpec(c, tokenIn);
  if (!inSpec) {
    return `Unknown tokenIn '${tokenIn}' on ${c}. Pass a known symbol (WETH, USDC, AERO, CBETH, DAI) or 0x contract address.`;
  }
  const outSpec = resolveTokenSpec(c, tokenOut);
  if (!outSpec) {
    return `Unknown tokenOut '${tokenOut}' on ${c}. Pass a known symbol or 0x contract address.`;
  }
  if (inSpec.address.toLowerCase() === outSpec.address.toLowerCase()) {
    return "tokenIn and tokenOut must be distinct token addresses.";
  }
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0 || num > 1e12) {
    return "amount must be a positive number (human token units, e.g. 0.5 or 100).";
  }
  return null;
}

export function validateCalldataParams(params) {
  const baseErr = validateSwapParams(params);
  if (baseErr) return baseErr;
  const senderErr = validateAddress(params.sender, "sender");
  if (senderErr) return senderErr;
  if (params.recipient) {
    const recErr = validateAddress(params.recipient, "recipient");
    if (recErr) return recErr;
  }
  if (params.slippageBps !== undefined) {
    const bps = Number(params.slippageBps);
    if (!Number.isFinite(bps) || bps < 1 || bps > 500) {
      return "slippageBps must be between 1 and 500 (0.01% to 5.00%).";
    }
  }
  return null;
}

export function validateSupplyParams({ chain = "base", contract, holder, spender }) {
  const chainErr = validateChain(chain);
  if (chainErr) return chainErr;
  const c = normalizeChain(chain);
  const resolved = resolveTokenSpec(c, contract);
  if (!resolved) {
    return `Invalid contract '${contract}': provide a 0x address or known symbol on ${c}.`;
  }
  if (holder) {
    const hErr = validateAddress(holder, "holder");
    if (hErr) return hErr;
  }
  if (spender) {
    const sErr = validateAddress(spender, "spender");
    if (sErr) return sErr;
  }
  return null;
}

export function validateLiquidityParams({ chain = "base", token }) {
  const chainErr = validateChain(chain);
  if (chainErr) return chainErr;
  const c = normalizeChain(chain);
  if (!resolveTokenSpec(c, token)) {
    return `Unknown token '${token}' on ${c}. Pass a 0x address or known symbol.`;
  }
  return null;
}

export function decimalToAtomic(amountStr, decimals) {
  const s = String(amountStr).trim();
  const [wholeRaw, fracRaw = ""] = s.split(".");
  const whole = wholeRaw.replace(/[^0-9]/g, "") || "0";
  const frac = fracRaw.replace(/[^0-9]/g, "").slice(0, decimals).padEnd(decimals, "0");
  const combined = BigInt(whole) * 10n ** BigInt(decimals) + BigInt(frac || "0");
  return combined.toString();
}

export function atomicToDecimal(rawStr, decimals, precision = 6) {
  const val = BigInt(rawStr || "0");
  const base = 10n ** BigInt(decimals);
  const whole = val / base;
  const rem = val % base;
  if (decimals === 0 || rem === 0n) return whole.toString();
  const fracFull = rem.toString().padStart(decimals, "0");
  const fracTrimmed = fracFull.slice(0, precision).replace(/0+$/, "");
  return fracTrimmed ? `${whole}.${fracTrimmed}` : whole.toString();
}

export function decodeAbiUint256(hex) {
  if (!hex || typeof hex !== "string" || !hex.startsWith("0x") || hex.length < 66) return null;
  try {
    return BigInt("0x" + hex.slice(2, 66)).toString();
  } catch {
    return null;
  }
}

export function decodeAbiString(hex) {
  if (!hex || typeof hex !== "string" || !hex.startsWith("0x") || hex === "0x") return null;
  const body = hex.slice(2);
  try {
    if (body.length === 64) {
      // bytes32 string (e.g. MKR-style tokens)
      const buf = Buffer.from(body, "hex").toString("utf8").replace(/\0+$/, "").trim();
      return buf || null;
    }
    if (body.length >= 192) {
      const offset = parseInt(body.slice(0, 64), 16) * 2;
      const len = parseInt(body.slice(offset, offset + 64), 16);
      if (Number.isFinite(len) && len > 0 && len < 256) {
        const strHex = body.slice(offset + 64, offset + 64 + len * 2);
        return Buffer.from(strHex, "hex").toString("utf8").replace(/\0+$/, "").trim() || null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function encodeApproveCalldata(spenderAddress, amountAtomic) {
  const spender = spenderAddress.toLowerCase().replace(/^0x/, "").padStart(64, "0");
  const amountHex = BigInt(amountAtomic).toString(16).padStart(64, "0");
  return `0x095ea7b3${spender}${amountHex}`;
}

async function fetchJsonWithTimeout(url, options = {}, fetchFn = fetch, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetchFn(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "User-Agent": "SwapPulse-x402/1.0",
        Accept: "application/json",
        ...(options.headers || {}),
      },
    });
    const text = await resp.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    return { ok: resp.ok, status: resp.status, json, text };
  } finally {
    clearTimeout(timer);
  }
}

async function rpcEthCall(chain, to, data, fetchFn = fetch) {
  const cfg = EVM_PAYMENT_CHAINS[chain];
  const urls = cfg?.rpcUrls || (cfg?.rpcUrl ? [cfg.rpcUrl] : []);
  for (const rpc of urls) {
    try {
      const res = await fetchJsonWithTimeout(
        rpc,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "eth_call",
            params: [{ to, data }, "latest"],
          }),
        },
        fetchFn,
        4500
      );
      if (res.ok && res.json && typeof res.json.result === "string" && res.json.result !== "0x") {
        return { ok: true, result: res.json.result, rpc };
      }
    } catch {
      // try next RPC
    }
  }
  return { ok: false, result: null, rpc: null };
}

async function hydrateTokenMetadata(chain, tokenSpec, fetchFn = fetch) {
  if (tokenSpec.decimals !== null && tokenSpec.symbol) {
    return tokenSpec;
  }
  const [decRes, symRes, nameRes] = await Promise.all([
    rpcEthCall(chain, tokenSpec.address, "0x313ce567", fetchFn),
    rpcEthCall(chain, tokenSpec.address, "0x95d89b41", fetchFn),
    rpcEthCall(chain, tokenSpec.address, "0x06fdde03", fetchFn),
  ]);
  const decRaw = decodeAbiUint256(decRes.result);
  const decimals = decRaw !== null ? Math.min(36, Math.max(0, Number(decRaw))) : 18;
  const symbol = decodeAbiString(symRes.result) || tokenSpec.symbol || "TOKEN";
  const name = decodeAbiString(nameRes.result) || symbol;
  return {
    ...tokenSpec,
    decimals,
    symbol,
    name,
  };
}

export async function fetchTokenSupply(
  { chain = "base", contract, holder = null, spender = null },
  fetchFn = fetch
) {
  const c = normalizeChain(chain);
  const spec = resolveTokenSpec(c, contract);
  const addr = spec.address;

  const calls = [
    rpcEthCall(c, addr, "0x18160ddd", fetchFn), // totalSupply()
    rpcEthCall(c, addr, "0x313ce567", fetchFn), // decimals()
    rpcEthCall(c, addr, "0x95d89b41", fetchFn), // symbol()
    rpcEthCall(c, addr, "0x06fdde03", fetchFn), // name()
    rpcEthCall(
      c,
      addr,
      "0x01ffc9a780ac58cd00000000000000000000000000000000000000000000000000000000",
      fetchFn
    ), // ERC-165 supportsInterface(ERC721)
  ];

  if (holder) {
    const hPad = holder.toLowerCase().replace(/^0x/, "").padStart(64, "0");
    calls.push(rpcEthCall(c, addr, `0x70a08231${hPad}`, fetchFn)); // balanceOf(holder)
    if (spender) {
      const sPad = spender.toLowerCase().replace(/^0x/, "").padStart(64, "0");
      calls.push(rpcEthCall(c, addr, `0xdd62ed3e${hPad}${sPad}`, fetchFn)); // allowance(holder, spender)
    }
  }

  const results = await Promise.all(calls);
  const [supplyRes, decRes, symRes, nameRes, erc721Res, balRes, allowRes] = results;

  const totalSupplyRaw = decodeAbiUint256(supplyRes.result);
  const decParsed = decodeAbiUint256(decRes.result);
  const isErc721 = Boolean(
    erc721Res?.result && decodeAbiUint256(erc721Res.result) === "1"
  );
  const decimals = isErc721
    ? 0
    : decParsed !== null
      ? Number(decParsed)
      : spec.decimals ?? 18;
  const symbol = decodeAbiString(symRes.result) || spec.symbol || "UNKNOWN";
  const name = decodeAbiString(nameRes.result) || symbol;

  const totalSupplyFormatted =
    totalSupplyRaw !== null ? atomicToDecimal(totalSupplyRaw, decimals, 6) : null;

  const holderBalanceRaw = balRes ? decodeAbiUint256(balRes.result) : null;
  const allowanceRaw = allowRes ? decodeAbiUint256(allowRes.result) : null;

  const payload = {
    chain: c,
    chainId: EVM_PAYMENT_CHAINS[c].chainId,
    contract: addr,
    standard: isErc721 ? "ERC-721" : "ERC-20",
    symbol,
    name,
    decimals,
    totalSupplyRaw,
    totalSupplyFormatted,
    rpcUsed: supplyRes.rpc || decRes.rpc || EVM_PAYMENT_CHAINS[c].rpcUrl,
    ...(holder
      ? {
          holder,
          holderBalanceRaw,
          holderBalanceFormatted:
            holderBalanceRaw !== null ? atomicToDecimal(holderBalanceRaw, decimals, 6) : null,
        }
      : {}),
    ...(holder && spender
      ? {
          spender,
          allowanceRaw,
          allowanceFormatted:
            allowanceRaw !== null ? atomicToDecimal(allowanceRaw, decimals, 6) : null,
        }
      : {}),
    fetchedAt: new Date().toISOString(),
  };

  return {
    ...payload,
    auditReceipt: sha256(payload),
  };
}

export async function fetchSwapQuote(
  { chain = "base", tokenIn = "WETH", tokenOut = "USDC", amount = "1" },
  fetchFn = fetch
) {
  const c = normalizeChain(chain);
  const cfg = EVM_PAYMENT_CHAINS[c];
  const [inMeta, outMeta] = await Promise.all([
    hydrateTokenMetadata(c, resolveTokenSpec(c, tokenIn), fetchFn),
    hydrateTokenMetadata(c, resolveTokenSpec(c, tokenOut), fetchFn),
  ]);

  const amountInAtomic = decimalToAtomic(amount, inMeta.decimals);
  const kyberUrl = `https://aggregator-api.kyberswap.com/${cfg.kyberSlug}/api/v1/routes?tokenIn=${inMeta.address}&tokenOut=${outMeta.address}&amountIn=${amountInAtomic}`;
  const ooUrl = `https://open-api.openocean.finance/v3/${cfg.openOceanSlug}/quote?inTokenAddress=${inMeta.address}&outTokenAddress=${outMeta.address}&amount=${amount}&gasPrice=0.05`;
  const psUrl = `https://apiv5.paraswap.io/prices?srcToken=${inMeta.address}&destToken=${outMeta.address}&amount=${amountInAtomic}&srcDecimals=${inMeta.decimals}&destDecimals=${outMeta.decimals}&network=${cfg.chainId}`;

  const [kyberRes, ooRes, psRes] = await Promise.all([
    fetchJsonWithTimeout(kyberUrl, {}, fetchFn, 7000).catch(() => ({ ok: false })),
    fetchJsonWithTimeout(ooUrl, {}, fetchFn, 7000).catch(() => ({ ok: false })),
    fetchJsonWithTimeout(psUrl, {}, fetchFn, 7000).catch(() => ({ ok: false })),
  ]);

  const quotes = [];

  const kyberRoute = kyberRes?.json?.data?.routeSummary;
  if (kyberRes.ok && kyberRoute?.amountOut) {
    const amountOutFormatted = atomicToDecimal(kyberRoute.amountOut, outMeta.decimals, 6);
    quotes.push({
      venue: "kyberswap",
      amountOutAtomic: String(kyberRoute.amountOut),
      amountOut: Number(amountOutFormatted),
      amountOutFormatted,
      amountInUsd: kyberRoute.amountInUsd ? Number(kyberRoute.amountInUsd) : null,
      amountOutUsd: kyberRoute.amountOutUsd ? Number(kyberRoute.amountOutUsd) : null,
      gasUsd: kyberRoute.gasUsd ? Number(kyberRoute.gasUsd) : null,
      routerAddress: kyberRes?.json?.data?.routerAddress || null,
      _routeSummary: kyberRoute,
    });
  }

  const ooData = ooRes?.json?.data;
  if (ooRes.ok && ooData?.outAmount) {
    const amountOutFormatted = atomicToDecimal(ooData.outAmount, outMeta.decimals, 6);
    quotes.push({
      venue: "openocean",
      amountOutAtomic: String(ooData.outAmount),
      amountOut: Number(amountOutFormatted),
      amountOutFormatted,
      amountInUsd: ooData.inToken?.usd ? Number(ooData.inToken.usd) * Number(amount) : null,
      amountOutUsd: ooData.outToken?.usd ? Number(ooData.outToken.usd) * Number(amountOutFormatted) : null,
      gasUsd: ooData.estimatedGas ? Number((Number(ooData.estimatedGas) * 5e-11 * 2000).toFixed(4)) : null,
      routerAddress: null,
    });
  }

  const psRoute = psRes?.json?.priceRoute;
  if (psRes.ok && psRoute?.destAmount) {
    const amountOutFormatted = atomicToDecimal(psRoute.destAmount, outMeta.decimals, 6);
    quotes.push({
      venue: "paraswap",
      amountOutAtomic: String(psRoute.destAmount),
      amountOut: Number(amountOutFormatted),
      amountOutFormatted,
      amountInUsd: psRoute.srcUSD ? Number(psRoute.srcUSD) : null,
      amountOutUsd: psRoute.destUSD ? Number(psRoute.destUSD) : null,
      gasUsd: psRoute.gasCostUSD ? Number(psRoute.gasCostUSD) : null,
      routerAddress: psRoute.tokenTransferProxy || null,
    });
  }

  quotes.sort((a, b) => {
    const diff = BigInt(b.amountOutAtomic) - BigInt(a.amountOutAtomic);
    return diff > 0n ? 1 : diff < 0n ? -1 : 0;
  });

  const best = quotes[0] || null;
  const runnerUp = quotes[1] || null;
  let spreadBps = null;
  if (best && runnerUp && BigInt(runnerUp.amountOutAtomic) > 0n) {
    const diff = Number(BigInt(best.amountOutAtomic) - BigInt(runnerUp.amountOutAtomic));
    const base = Number(BigInt(runnerUp.amountOutAtomic));
    spreadBps = Number(((diff / base) * 10000).toFixed(2));
  }

  const executionPrice = best ? Number((best.amountOut / Number(amount)).toFixed(8)) : null;

  const cleanQuotes = quotes.map(({ _routeSummary, ...rest }) => rest);

  const payload = {
    chain: c,
    chainId: cfg.chainId,
    tokenIn: {
      symbol: inMeta.symbol,
      address: inMeta.address,
      decimals: inMeta.decimals,
      amount: String(amount),
      amountAtomic: amountInAtomic,
    },
    tokenOut: {
      symbol: outMeta.symbol,
      address: outMeta.address,
      decimals: outMeta.decimals,
    },
    bestQuote: best ? (({ _routeSummary, ...r }) => r)(best) : null,
    executionPrice,
    spreadVsRunnerUpBps: spreadBps,
    venuesResponded: cleanQuotes.length,
    quotesByVenue: cleanQuotes,
    fetchedAt: new Date().toISOString(),
  };

  return {
    ...payload,
    _kyberRouteSummary: kyberRoute || null,
    auditReceipt: sha256(payload),
  };
}

export async function fetchSwapCalldata(
  {
    chain = "base",
    tokenIn = "WETH",
    tokenOut = "USDC",
    amount = "0.1",
    sender,
    recipient,
    slippageBps = 50,
  },
  fetchFn = fetch
) {
  const c = normalizeChain(chain);
  const cfg = EVM_PAYMENT_CHAINS[c];
  const bps = Math.min(500, Math.max(1, Math.round(Number(slippageBps) || 50)));
  const rec = recipient || sender;

  const quoteResult = await fetchSwapQuote({ chain: c, tokenIn, tokenOut, amount }, fetchFn);
  const amountInAtomic = quoteResult.tokenIn.amountAtomic;
  const outDecimals = quoteResult.tokenOut.decimals;

  let calldataBuilt = null;
  if (quoteResult._kyberRouteSummary) {
    const buildRes = await fetchJsonWithTimeout(
      `https://aggregator-api.kyberswap.com/${cfg.kyberSlug}/api/v1/route/build`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routeSummary: quoteResult._kyberRouteSummary,
          sender,
          recipient: rec,
          slippageTolerance: bps,
        }),
      },
      fetchFn,
      8000
    ).catch(() => ({ ok: false }));

    const bd = buildRes?.json?.data;
    if (buildRes.ok && bd?.data && bd?.routerAddress) {
      const estOut = BigInt(bd.amountOut || quoteResult.bestQuote.amountOutAtomic);
      const minOut = (estOut * BigInt(10000 - bps)) / 10000n;
      calldataBuilt = {
        aggregator: "kyberswap",
        routerAddress: bd.routerAddress,
        allowanceTarget: bd.routerAddress,
        to: bd.routerAddress,
        data: bd.data,
        value: bd.transactionValue || "0",
        estimatedGas: bd.gas || null,
        gasUsd: bd.gasUsd ? Number(bd.gasUsd) : null,
        expectedAmountOutAtomic: estOut.toString(),
        expectedAmountOutFormatted: atomicToDecimal(estOut.toString(), outDecimals, 6),
        minAmountOutAtomic: minOut.toString(),
        minAmountOutFormatted: atomicToDecimal(minOut.toString(), outDecimals, 6),
      };
    }
  }

  // Fallback to OpenOcean swap_quote if KyberSwap build failed
  if (!calldataBuilt) {
    const slippagePct = Number((bps / 100).toFixed(2));
    const ooSwapUrl = `https://open-api.openocean.finance/v3/${cfg.openOceanSlug}/swap_quote?inTokenAddress=${quoteResult.tokenIn.address}&outTokenAddress=${quoteResult.tokenOut.address}&amount=${amount}&gasPrice=0.05&slippage=${slippagePct}&account=${sender}`;
    const ooRes = await fetchJsonWithTimeout(ooSwapUrl, {}, fetchFn, 8000).catch(() => ({ ok: false }));
    const od = ooRes?.json?.data;
    if (ooRes.ok && od?.data && od?.to) {
      const estOut = BigInt(od.outAmount || "0");
      const minOut = BigInt(od.minOutAmount || ((estOut * BigInt(10000 - bps)) / 10000n).toString());
      calldataBuilt = {
        aggregator: "openocean",
        routerAddress: od.to,
        allowanceTarget: od.to,
        to: od.to,
        data: od.data,
        value: od.value || "0",
        estimatedGas: od.estimatedGas ? String(od.estimatedGas) : null,
        gasUsd: null,
        expectedAmountOutAtomic: estOut.toString(),
        expectedAmountOutFormatted: atomicToDecimal(estOut.toString(), outDecimals, 6),
        minAmountOutAtomic: minOut.toString(),
        minAmountOutFormatted: atomicToDecimal(minOut.toString(), outDecimals, 6),
      };
    }
  }

  const approveCalldata = calldataBuilt
    ? {
        to: quoteResult.tokenIn.address,
        spender: calldataBuilt.allowanceTarget,
        amountAtomic: amountInAtomic,
        data: encodeApproveCalldata(calldataBuilt.allowanceTarget, amountInAtomic),
      }
    : null;

  const { _kyberRouteSummary, ...cleanQuote } = quoteResult;

  const payload = {
    chain: c,
    chainId: cfg.chainId,
    sender,
    recipient: rec,
    slippageBps: bps,
    tokenIn: cleanQuote.tokenIn,
    tokenOut: cleanQuote.tokenOut,
    bestQuote: cleanQuote.bestQuote,
    transaction: calldataBuilt,
    approveCalldata,
    safetyNotice:
      "Read-only calldata assembly. Verify allowance and simulate eth_estimateGas before signing with your own key.",
    fetchedAt: new Date().toISOString(),
  };

  return {
    ...payload,
    auditReceipt: sha256(payload),
  };
}

export async function fetchPoolLiquidity({ chain = "base", token = "AERO" }, fetchFn = fetch) {
  const c = normalizeChain(chain);
  const cfg = EVM_PAYMENT_CHAINS[c];
  const spec = await hydrateTokenMetadata(c, resolveTokenSpec(c, token), fetchFn);
  const url = `https://api.dexscreener.com/latest/dex/tokens/${spec.address}`;
  const res = await fetchJsonWithTimeout(url, {}, fetchFn, 8000);
  const pairsRaw = Array.isArray(res?.json?.pairs) ? res.json.pairs : [];
  const chainPairs = pairsRaw
    .filter((p) => String(p.chainId || "").toLowerCase() === cfg.dexScreenerSlug)
    .sort((a, b) => Number(b.liquidity?.usd || 0) - Number(a.liquidity?.usd || 0));

  const topPools = chainPairs.slice(0, 8).map((p) => ({
    dexId: p.dexId,
    pairAddress: p.pairAddress,
    pairLabel: `${p.baseToken?.symbol || "?"}/${p.quoteToken?.symbol || "?"}`,
    priceUsd: p.priceUsd ? Number(p.priceUsd) : null,
    liquidityUsd: Number(p.liquidity?.usd || 0),
    volume24hUsd: Number(p.volume?.h24 || 0),
    fdvUsd: p.fdv ? Number(p.fdv) : null,
    txns24h: (p.txns?.h24?.buys || 0) + (p.txns?.h24?.sells || 0),
  }));

  const totalLiquidityUsd = Number(
    chainPairs.reduce((acc, p) => acc + Number(p.liquidity?.usd || 0), 0).toFixed(2)
  );
  const totalVolume24hUsd = Number(
    chainPairs.reduce((acc, p) => acc + Number(p.volume?.h24 || 0), 0).toFixed(2)
  );
  const topPoolLiq = topPools[0]?.liquidityUsd || 0;
  const estimateSlippagePct = (tradeUsd) =>
    topPoolLiq > 0 ? Number(((tradeUsd / (2 * topPoolLiq)) * 100).toFixed(4)) : null;

  const payload = {
    chain: c,
    chainId: cfg.chainId,
    token: {
      symbol: topPools[0] ? spec.symbol : spec.symbol,
      address: spec.address,
      priceUsd: topPools[0]?.priceUsd || null,
    },
    poolCountOnChain: chainPairs.length,
    totalLiquidityUsd,
    totalVolume24hUsd,
    volumeToLiquidityRatio:
      totalLiquidityUsd > 0 ? Number((totalVolume24hUsd / totalLiquidityUsd).toFixed(3)) : 0,
    estimatedSlippagePct: {
      usd1k: estimateSlippagePct(1000),
      usd10k: estimateSlippagePct(10000),
      usd50k: estimateSlippagePct(50000),
    },
    topPools,
    fetchedAt: new Date().toISOString(),
  };

  return {
    ...payload,
    auditReceipt: sha256(payload),
  };
}

export function getSampleQuote() {
  return {
    sample: true,
    chain: "base",
    chainId: 8453,
    tokenIn: {
      symbol: "WETH",
      address: "0x4200000000000000000000000000000000000006",
      decimals: 18,
      amount: "1",
      amountAtomic: "1000000000000000000",
    },
    tokenOut: {
      symbol: "USDC",
      address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      decimals: 6,
    },
    bestQuote: {
      venue: "kyberswap",
      amountOutAtomic: "1463717560",
      amountOut: 1463.71756,
      amountOutFormatted: "1463.71756",
      gasUsd: 0.0042,
      routerAddress: "0x6131B5fae19EA4f9D964eAc0408E4408b66337b5",
    },
    executionPrice: 1463.71756,
    spreadVsRunnerUpBps: 4.12,
    venuesResponded: 3,
    quotesByVenue: [
      { venue: "kyberswap", amountOut: 1463.71756, amountOutFormatted: "1463.71756", gasUsd: 0.0042 },
      { venue: "openocean", amountOut: 1463.1145, amountOutFormatted: "1463.1145", gasUsd: 0.0048 },
      { venue: "paraswap", amountOut: 1462.95, amountOutFormatted: "1462.95", gasUsd: 0.0051 },
    ],
  };
}

export function getSampleCalldata() {
  return {
    sample: true,
    chain: "base",
    chainId: 8453,
    sender: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C",
    recipient: "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C",
    slippageBps: 50,
    transaction: {
      aggregator: "kyberswap",
      routerAddress: "0x6131B5fae19EA4f9D964eAc0408E4408b66337b5",
      allowanceTarget: "0x6131B5fae19EA4f9D964eAc0408E4408b66337b5",
      to: "0x6131B5fae19EA4f9D964eAc0408E4408b66337b5",
      data: "0xe21fd0e9...",
      value: "0",
      expectedAmountOutFormatted: "146.371755",
      minAmountOutFormatted: "145.639896",
      gasUsd: 0.0042,
    },
    approveCalldata: {
      to: "0x4200000000000000000000000000000000000006",
      spender: "0x6131B5fae19EA4f9D964eAc0408E4408b66337b5",
      amountAtomic: "100000000000000000",
      data: "0x095ea7b30000000000000000000000006131b5fae19ea4f9d964eac0408e4408b66337b5000000000000000000000000000000000000000000000000016345785d8a0000",
    },
  };
}

export function getSampleSupply() {
  return {
    sample: true,
    chain: "base",
    chainId: 8453,
    contract: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    standard: "ERC-20",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    totalSupplyRaw: "3912450123456789",
    totalSupplyFormatted: "3912450123.456789",
  };
}

export function getSampleLiquidity() {
  return {
    sample: true,
    chain: "base",
    chainId: 8453,
    token: { symbol: "AERO", address: "0x940181a94A35A4569E4529A3CDfB74e38FD98631", priceUsd: 0.92 },
    poolCountOnChain: 42,
    totalLiquidityUsd: 38420190.5,
    totalVolume24hUsd: 19240100.25,
    volumeToLiquidityRatio: 0.501,
    estimatedSlippagePct: { usd1k: 0.0021, usd10k: 0.0214, usd50k: 0.107 },
  };
}
