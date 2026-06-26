# BestSwap — Uniswap V2 swap wrapper with protocol fee and BPS slippage protection

> Swap ERC20 tokens via Uniswap V2 with a built-in protocol fee and automatic slippage guard — no manual minAmountOut calculation needed.

![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?logo=solidity)
![Foundry](https://img.shields.io/badge/Tested%20with-Foundry-black)
![Tests](https://img.shields.io/badge/tests-20%20passing-success)
![License](https://img.shields.io/badge/license-MIT-blue)

🔗 **Live demo:** https://best-swap-b10.netlify.app
📜 **Contracts (Sepolia):** [BestSwap](https://sepolia.etherscan.io/address/0xfD372C5EbeCB55327955e7e72fab964DadC1d621) · [ALPHA](https://sepolia.etherscan.io/address/0xa1CFD0Acf5E12928CC82Af96aAC145A7e61beF33) · [BETA](https://sepolia.etherscan.io/address/0xa6b347ca0412b4632621E8943402F99f7f5C5328)

---

## What it does

- Wraps **Uniswap V2 Router** to add protocol-level features.
- Deducts a configurable **protocol fee** (in basis points) from each swap.
- Calculates **minAmountOut automatically** from the current price + a user-specified slippage BPS — no need to manually compute off-chain.
- Exposes a **`previewSwap`** view so users can see the expected output and fee before committing.
- Owner can update the fee rate and fee collector address at any time.

## How it works

```mermaid
flowchart LR
    User -->|amountIn + maxSlippageBps| BestSwap
    BestSwap -->|deduct fee| FeeCollector
    BestSwap -->|getAmountsOut| UniswapV2
    UniswapV2 -->|expectedOut| BestSwap
    BestSwap -->|minOut = expectedOut × 1 - slippage| BestSwap
    BestSwap -->|swapExactTokensForTokens| UniswapV2
    UniswapV2 -->|tokenOut| User
```

## Tech stack

| Layer | Tech |
|-------|------|
| Smart contract | Solidity 0.8.24 |
| Standards | OpenZeppelin SafeERC20, Ownable |
| DEX integration | Uniswap V2 Router interface |
| Dev / testing | Foundry + MockRouter (no mainnet fork needed) |
| Frontend | Next.js + wagmi + viem + RainbowKit |
| Network | Ethereum Sepolia testnet |

## Key design decisions

**BPS slippage instead of raw minAmountOut**
Passing a raw `minAmountOut` requires off-chain price computation and goes stale immediately. Instead, the contract calls `getAmountsOut` on-chain at execution time and applies the slippage percentage — giving fresher protection without frontend math.

**Fee deducted before the swap**
The fee is taken from the input token before forwarding to Uniswap. This keeps accounting simple: the router only ever sees `amountAfterFee`, so fee logic is fully isolated from swap logic.

**MockRouter for testing (no fork)**
Uniswap V2 tests typically require a mainnet/testnet fork. Instead, a `MockRouter` with a fixed 1:2 rate is used in tests, letting us verify all fee, slippage, and access-control logic without network dependencies or slow RPC calls.

**`SafeERC20` for all transfers**
Some ERC20 tokens (USDT, for instance) don't return a bool on `transfer`. `SafeERC20` wraps these calls safely to prevent silent failures.

## Testing ⭐

```bash
forge test -vvv
```

20 tests covering:
- ✅ Constructor sets correct values
- ✅ Reverts: zero router, zero fee collector, fee > 5%
- ✅ Swap deducts correct fee to collector
- ✅ Swap sends correct output to user
- ✅ Swap emits `Swapped` event with correct args
- ✅ Reverts: zero amount, invalid path (< 2 tokens), expired deadline
- ✅ `previewSwap` returns correct expected output and fee
- ✅ `previewSwap` is a pure view — no state change
- ✅ `setFeeBps` updates value and emits event
- ✅ `setFeeCollector` updates address
- ✅ Owner-only guards on both setters
- ✅ **Fuzz:** 1000 random input amounts — fee always correct

## Run locally

```bash
forge build
forge test -vvv

cp .env.example .env
# fill in SEPOLIA_RPC_URL, PRIVATE_KEY, DEPLOYER_ADDRESS
source .env && forge script script/Deploy.s.sol \
  --rpc-url $SEPOLIA_RPC_URL --private-key $PRIVATE_KEY --broadcast
```

## What I learned

Testing DeFi integrations without a mainnet fork is possible — and faster — when you isolate your contract's logic from the external protocol. The `MockRouter` pattern lets fuzz tests run in milliseconds while still covering all the interesting behavior. The slippage-via-BPS design also revealed a subtle ordering issue: you must call `getAmountsOut` with `amountAfterFee` (not `amountIn`), otherwise your minOut is calculated against a larger amount than what actually hits the pool.

---

## Contact

**Armando Ochoa** · Smart Contract Developer
📧 armaochoa99@gmail.com · Open to Web3 opportunities.

> Built as part of my blockchain developer journey.
