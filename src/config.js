/**
 * Core configuration for SwapPulse x402.
 */

export const SERVICE_ID = "swappulse-x402";
export const SERVICE_NAME = "SwapPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://swappulse.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/swappulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/swappulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/swappulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.SWAPPULSE_LICENSE_SECRET || "swappulse-x402-dex-kit-secret-2026";

export const PRICING = {
  quoteAtomic: "2000", // $0.002 USDC on Base
  calldataAtomic: "4000", // $0.004 USDC on Base
  supplyAtomic: "1000", // $0.001 USDC on Base
  liquidityAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    nativeSymbol: "ETH",
    kyberSlug: "base",
    openOceanSlug: "base",
    dexScreenerSlug: "base",
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    nativeSymbol: "ETH",
    kyberSlug: "arbitrum",
    openOceanSlug: "arbitrum",
    dexScreenerSlug: "arbitrum",
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    nativeSymbol: "ETH",
    kyberSlug: "optimism",
    openOceanSlug: "optimism",
    dexScreenerSlug: "optimism",
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    nativeSymbol: "POL",
    kyberSlug: "polygon",
    openOceanSlug: "polygon",
    dexScreenerSlug: "polygon",
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    nativeSymbol: "ETH",
    kyberSlug: "ethereum",
    openOceanSlug: "eth",
    dexScreenerSlug: "ethereum",
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const KNOWN_TOKENS_BY_CHAIN = {
  base: {
    ETH: { address: "0x4200000000000000000000000000000000000006", decimals: 18, symbol: "WETH" },
    WETH: { address: "0x4200000000000000000000000000000000000006", decimals: 18, symbol: "WETH" },
    USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6, symbol: "USDC" },
    USDBC: { address: "0xd9aAEc86B65D86f6A7B5B1b0c42FFA531710b6CA", decimals: 6, symbol: "USDbC" },
    DAI: { address: "0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb", decimals: 18, symbol: "DAI" },
    CBETH: { address: "0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22", decimals: 18, symbol: "cbETH" },
    CBBTC: { address: "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf", decimals: 8, symbol: "cbBTC" },
    AERO: { address: "0x940181a94A35A4569E4529A3CDfB74e38FD98631", decimals: 18, symbol: "AERO" },
    DEGEN: { address: "0x4ed4E862860beD51a9570b96d89aF5E1B0Efefed", decimals: 18, symbol: "DEGEN" },
    VIRTUAL: { address: "0x0b3e328455c4059EEb9e3f84b5543F74E24e7E1b", decimals: 18, symbol: "VIRTUAL" },
  },
  arbitrum: {
    ETH: { address: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1", decimals: 18, symbol: "WETH" },
    WETH: { address: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1", decimals: 18, symbol: "WETH" },
    USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6, symbol: "USDC" },
    USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6, symbol: "USDT" },
    ARB: { address: "0x912CE59144191C1204E64559FE8253a0e49E6548", decimals: 18, symbol: "ARB" },
    WBTC: { address: "0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f", decimals: 8, symbol: "WBTC" },
  },
  optimism: {
    ETH: { address: "0x4200000000000000000000000000000000000006", decimals: 18, symbol: "WETH" },
    WETH: { address: "0x4200000000000000000000000000000000000006", decimals: 18, symbol: "WETH" },
    USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6, symbol: "USDC" },
    USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6, symbol: "USDT" },
    OP: { address: "0x4200000000000000000000000000000000000042", decimals: 18, symbol: "OP" },
  },
  polygon: {
    POL: { address: "0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270", decimals: 18, symbol: "WPOL" },
    WPOL: { address: "0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270", decimals: 18, symbol: "WPOL" },
    WETH: { address: "0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619", decimals: 18, symbol: "WETH" },
    USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6, symbol: "USDC" },
    USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6, symbol: "USDT" },
  },
  ethereum: {
    ETH: { address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", decimals: 18, symbol: "WETH" },
    WETH: { address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", decimals: 18, symbol: "WETH" },
    USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6, symbol: "USDC" },
    USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6, symbol: "USDT" },
    DAI: { address: "0x6B175474E89094C44Da98b954EedeAC495271d0F", decimals: 18, symbol: "DAI" },
    WBTC: { address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599", decimals: 8, symbol: "WBTC" },
  },
};

export const SWAPPULSE_GUIDES = [
  {
    slug: "base-dex-swap-quote-calldata-api",
    title: "Base DEX Swap Quote & Executable Calldata API Without API Keys",
    description:
      "Compare live KyberSwap, OpenOcean, and ParaSwap swap quotes on Base and build slippage-guarded router calldata with zero API keys.",
    keyword: "base dex swap quote calldata api",
    faqQ: "How does SwapPulse generate executable Base DEX calldata without a paid API key?",
    faqA: "SwapPulse queries KyberSwap and OpenOcean public aggregator endpoints in real time, validates slippage tolerance (1-500 bps), and returns router address, hex calldata, minAmountOut, and ERC-20 approve calldata.",
  },
  {
    slug: "erc20-erc721-totalsupply-rpc-oracle",
    title: "Live ERC-20 & ERC-721 totalSupply(), Decimals & Allowance RPC API",
    description:
      "Read exact on-chain token totalSupply(), decimals(), symbol(), ERC-721 interface detection, and spender allowance via multi-RPC failover.",
    keyword: "erc20 totalsupply rpc api",
    faqQ: "Can SwapPulse detect whether a contract is ERC-20 or ERC-721?",
    faqA: "Yes. SwapPulse invokes eth_call for ERC-165 supportsInterface(0x80ac58cd), totalSupply(), decimals(), symbol(), and name() across redundant public EVM RPC nodes.",
  },
  {
    slug: "multi-dex-slippage-liquidity-depth",
    title: "DEX Pool Liquidity Depth & $1k-$50k Slippage Impact Simulator",
    description:
      "Measure aggregate DEX pool TVL, 24h volume, and deterministic constant-product slippage impact before executing on-chain swaps.",
    keyword: "dex pool liquidity slippage impact api",
    faqQ: "How is DEX trade slippage estimated across pools?",
    faqA: "SwapPulse aggregates top chain pairs from DexScreener and estimates constant-product price impact (tradeUsd / (2 * effectiveLiquidityUsd)) for $1k, $10k, and $50k orders.",
  },
  {
    slug: "compare-kyberswap-openocean-paraswap-base",
    title: "KyberSwap vs OpenOcean vs ParaSwap Routing Spread on Base L2",
    description:
      "Benchmark real-time aggregator execution spread, gas cost USD, and quote freshness across 3 DEX routers on Base, Arbitrum, Polygon & Ethereum.",
    keyword: "kyberswap openocean paraswap base routing",
    faqQ: "Why query multiple DEX aggregators before submitting a swap?",
    faqA: "Single-aggregator bots routinely lose 15-80 bps on mid-cap Base pairs. Comparing 3 routers concurrently exposes stale routes and verifies fair market execution.",
  },
  {
    slug: "x402-autonomous-trading-agent-swap-rail",
    title: "Equip AI Trading Agents With Pay-Per-Call Base DEX Execution via x402",
    description:
      "Let autonomous Claude, Cursor, or LangGraph agents fetch DEX quotes, calldata, and token supply at $0.001-$0.004 USDC per call via MCP or x402.",
    keyword: "x402 autonomous trading agent dex mcp",
    faqQ: "Does SwapPulse custody private keys or broadcast transactions?",
    faqA: "Never. SwapPulse is a read-only quoting and calldata assembly engine; your agent or hardware wallet retains full signing custody.",
  },
];
