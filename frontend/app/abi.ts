export const BEST_SWAP_ADDRESS = "0xfD372C5EbeCB55327955e7e72fab964DadC1d621" as const;

// Test tokens with Uniswap V2 liquidity on Sepolia (1:1 ALPHA/BETA pair)
export const ALPHA_TOKEN_ADDRESS = "0xa1CFD0Acf5E12928CC82Af96aAC145A7e61beF33" as const;
export const BETA_TOKEN_ADDRESS  = "0xa6b347ca0412b4632621E8943402F99f7f5C5328" as const;

export const BEST_SWAP_ABI = [
  {
    type: "function", name: "owner",
    inputs: [], outputs: [{ type: "address" }], stateMutability: "view",
  },
  {
    type: "function", name: "router",
    inputs: [], outputs: [{ type: "address" }], stateMutability: "view",
  },
  {
    type: "function", name: "feeCollector",
    inputs: [], outputs: [{ type: "address" }], stateMutability: "view",
  },
  {
    type: "function", name: "feeBps",
    inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view",
  },
  {
    type: "function", name: "BPS_BASE",
    inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view",
  },
  {
    type: "function", name: "MAX_FEE_BPS",
    inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view",
  },
  {
    type: "function", name: "previewSwap",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "path", type: "address[]" },
    ],
    outputs: [
      { name: "expectedOut", type: "uint256" },
      { name: "fee", type: "uint256" },
    ],
    stateMutability: "view",
  },
  {
    type: "function", name: "swap",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "maxSlippageBps", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amountOut", type: "uint256" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function", name: "setFeeBps",
    inputs: [{ name: "newFeeBps", type: "uint256" }],
    outputs: [], stateMutability: "nonpayable",
  },
  {
    type: "function", name: "setFeeCollector",
    inputs: [{ name: "newCollector", type: "address" }],
    outputs: [], stateMutability: "nonpayable",
  },
] as const;

export const ERC20_ABI = [
  {
    type: "function", name: "symbol",
    inputs: [], outputs: [{ type: "string" }], stateMutability: "view",
  },
  {
    type: "function", name: "decimals",
    inputs: [], outputs: [{ type: "uint8" }], stateMutability: "view",
  },
  {
    type: "function", name: "balanceOf",
    inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view",
  },
  {
    type: "function", name: "allowance",
    inputs: [{ type: "address" }, { type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view",
  },
  {
    type: "function", name: "approve",
    inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }], stateMutability: "nonpayable",
  },
] as const;
