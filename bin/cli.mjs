#!/usr/bin/env node
import readline from "node:readline";
import {
  fetchPoolLiquidity,
  fetchSwapQuote,
  fetchTokenSupply,
  getSampleCalldata,
  getSampleLiquidity,
  getSampleQuote,
  getSampleSupply,
} from "../src/swapEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

const args = process.argv.slice(2);

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const out = await handleMcpRequest(rpc);
      if (out !== null) process.stdout.write(JSON.stringify(out) + "\n");
    } catch (err) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n"
      );
    }
  });
} else if (args.includes("--sample")) {
  console.log(
    JSON.stringify(
      {
        quote: getSampleQuote(),
        calldata: getSampleCalldata(),
        supply: getSampleSupply(),
        liquidity: getSampleLiquidity(),
      },
      null,
      2
    )
  );
} else if (args.includes("--quote")) {
  const idx = args.indexOf("--quote");
  const chain = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "base";
  const tokenIn = args[idx + 2] && !args[idx + 2].startsWith("--") ? args[idx + 2] : "WETH";
  const tokenOut = args[idx + 3] && !args[idx + 3].startsWith("--") ? args[idx + 3] : "USDC";
  const amount = args[idx + 4] && !args[idx + 4].startsWith("--") ? args[idx + 4] : "1";
  console.log(JSON.stringify(await fetchSwapQuote({ chain, tokenIn, tokenOut, amount }), null, 2));
} else if (args.includes("--supply")) {
  const idx = args.indexOf("--supply");
  const chain = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "base";
  const contract = args[idx + 2] && !args[idx + 2].startsWith("--") ? args[idx + 2] : "USDC";
  console.log(JSON.stringify(await fetchTokenSupply({ chain, contract }), null, 2));
} else if (args.includes("--liquidity")) {
  const idx = args.indexOf("--liquidity");
  const chain = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1] : "base";
  const token = args[idx + 2] && !args[idx + 2].startsWith("--") ? args[idx + 2] : "AERO";
  console.log(JSON.stringify(await fetchPoolLiquidity({ chain, token }), null, 2));
} else {
  console.log(`SwapPulse x402 CLI
Usage:
  swappulse-x402 --sample
  swappulse-x402 --quote [chain] [tokenIn] [tokenOut] [amount]
  swappulse-x402 --supply [chain] [contract|symbol]
  swappulse-x402 --liquidity [chain] [token|symbol]
  swappulse-x402 --stdio`);
}
