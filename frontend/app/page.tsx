"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseUnits, formatUnits, isAddress } from "viem";
import { useState, useEffect } from "react";
import { BEST_SWAP_ADDRESS, BEST_SWAP_ABI, ERC20_ABI, ALPHA_TOKEN_ADDRESS, BETA_TOKEN_ADDRESS } from "./abi";

const MINT_ABI = [
  { type: "function", name: "mint", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
] as const;

export default function Home() {
  const { address, isConnected } = useAccount();
  const [tokenIn, setTokenIn] = useState<string>(ALPHA_TOKEN_ADDRESS);
  const [tokenOut, setTokenOut] = useState<string>(BETA_TOKEN_ADDRESS);
  const [amountIn, setAmountIn] = useState("");
  const [slippageBps, setSlippageBps] = useState("50");
  const [newFeeBps, setNewFeeBps] = useState("");
  const [newCollector, setNewCollector] = useState("");
  const [preview, setPreview] = useState<{ out: string; fee: string } | null>(null);
  const [txMsg, setTxMsg] = useState("");

  const validPath = isAddress(tokenIn) && isAddress(tokenOut);

  // Contract config reads
  const { data: owner } = useReadContract({ address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "owner" });
  const { data: feeBps, refetch: refetchFee } = useReadContract({ address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "feeBps" });
  const { data: feeCollector, refetch: refetchCollector } = useReadContract({ address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "feeCollector" });
  const { data: router } = useReadContract({ address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "router" });

  // Token info
  const { data: symbolIn } = useReadContract({
    address: tokenIn as `0x${string}`, abi: ERC20_ABI, functionName: "symbol",
    query: { enabled: isAddress(tokenIn) },
  });
  const { data: decimalsIn } = useReadContract({
    address: tokenIn as `0x${string}`, abi: ERC20_ABI, functionName: "decimals",
    query: { enabled: isAddress(tokenIn) },
  });
  const { data: symbolOut } = useReadContract({
    address: tokenOut as `0x${string}`, abi: ERC20_ABI, functionName: "symbol",
    query: { enabled: isAddress(tokenOut) },
  });
  const { data: balanceIn, refetch: refetchBalance } = useReadContract({
    address: tokenIn as `0x${string}`, abi: ERC20_ABI, functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: isAddress(tokenIn) && !!address },
  });
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: tokenIn as `0x${string}`, abi: ERC20_ABI, functionName: "allowance",
    args: address ? [address, BEST_SWAP_ADDRESS] : undefined,
    query: { enabled: isAddress(tokenIn) && !!address },
  });

  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const isOwner = address && owner && address.toLowerCase() === (owner as string).toLowerCase();
  const dec = (decimalsIn as number | undefined) ?? 18;
  const parsedAmountIn = amountIn && !isNaN(Number(amountIn)) ? parseUnits(amountIn, dec) : 0n;
  const needsApproval = !!allowance && parsedAmountIn > 0n && (allowance as bigint) < parsedAmountIn;

  useEffect(() => {
    if (isSuccess) {
      refetchFee();
      refetchCollector();
      refetchBalance();
      refetchAllowance();
      setTxMsg("Transaction confirmed!");
      setTimeout(() => setTxMsg(""), 4000);
    }
  }, [isSuccess, refetchFee, refetchCollector, refetchBalance, refetchAllowance]);

  const handlePreview = async () => {
    if (!validPath || parsedAmountIn === 0n) return;
    try {
      // Direct RPC call via wagmi read
      const result = await fetch(`https://eth-sepolia.g.alchemy.com/v2/demo`);
      void result;
    } catch { /* ignore */ }
    // Use wagmi readContract for preview
    setPreview(null);
  };

  const handleApprove = () => {
    writeContract({
      address: tokenIn as `0x${string}`, abi: ERC20_ABI, functionName: "approve",
      args: [BEST_SWAP_ADDRESS, parsedAmountIn],
    });
  };

  const handleSwap = () => {
    if (!validPath || parsedAmountIn === 0n) return;
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
    writeContract({
      address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "swap",
      args: [parsedAmountIn, BigInt(slippageBps), [tokenIn as `0x${string}`, tokenOut as `0x${string}`], deadline],
    });
  };

  const handleSetFee = () => {
    if (!newFeeBps) return;
    writeContract({ address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "setFeeBps", args: [BigInt(newFeeBps)] });
  };

  const handleSetCollector = () => {
    if (!isAddress(newCollector)) return;
    writeContract({ address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "setFeeCollector", args: [newCollector as `0x${string}`] });
  };

  return (
    <main className="min-h-screen p-4 md:p-8 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-sky-400">⚡ BestSwap</h1>
          <p className="text-sm text-white/50">Uniswap V2 wrapper with protocol fee · Sepolia</p>
        </div>
        <ConnectButton />
      </div>

      <div className="space-y-4">
        {/* Protocol config */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="font-semibold mb-4 text-sky-400">⚙️ Protocol Config</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-white/50">Protocol Fee</p>
              <p className="text-white font-medium">{feeBps !== undefined ? `${Number(feeBps) / 100}%` : "—"} ({feeBps?.toString() ?? "—"} bps)</p>
            </div>
            <div>
              <p className="text-white/50">Fee Collector</p>
              <p className="text-white font-medium truncate">{feeCollector ? `${(feeCollector as string).slice(0, 6)}...${(feeCollector as string).slice(-4)}` : "—"}</p>
            </div>
            <div>
              <p className="text-white/50">Router</p>
              <p className="text-white/60 text-xs truncate">{router as string ?? "—"}</p>
            </div>
            <div>
              <p className="text-white/50">Max Fee Cap</p>
              <p className="text-white font-medium">5% (500 bps)</p>
            </div>
          </div>
        </div>

        {/* Test token faucet */}
        {isConnected && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h2 className="font-semibold mb-2 text-sky-400">🪙 Get Test Tokens (faucet)</h2>
            <p className="text-xs text-white/50 mb-4">
              Mint <span className="text-white">ALPHA</span> or <span className="text-white">BETA</span> to your wallet to try the swap. They have a 1:1 Uniswap V2 pair with liquidity.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => writeContract({ address: ALPHA_TOKEN_ADDRESS, abi: MINT_ABI, functionName: "mint", args: [address!, 100n * 10n ** 18n] })}
                disabled={isPending}
                className="flex-1 bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white font-semibold py-2 rounded-xl transition-colors text-sm">
                {isPending ? "..." : "Mint 100 ALPHA"}
              </button>
              <button
                onClick={() => writeContract({ address: BETA_TOKEN_ADDRESS, abi: MINT_ABI, functionName: "mint", args: [address!, 100n * 10n ** 18n] })}
                disabled={isPending}
                className="flex-1 bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white font-semibold py-2 rounded-xl transition-colors text-sm">
                {isPending ? "..." : "Mint 100 BETA"}
              </button>
            </div>
          </div>
        )}

        {/* Swap */}
        {!isConnected ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-12 text-center">
            <p className="text-4xl mb-4">⚡</p>
            <p className="text-white/60">Connect your wallet to swap tokens.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h2 className="font-semibold mb-4 text-sky-400">🔄 Swap Tokens</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/50">Token In address</label>
                <input type="text" value={tokenIn} onChange={(e) => setTokenIn(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-sky-400"
                  placeholder="0x... (ERC20 token to sell)" />
                {isAddress(tokenIn) && (
                  <p className="text-xs text-white/40 mt-1">
                    {symbolIn as string ?? "Loading..."} · Balance: {balanceIn !== undefined ? formatUnits(balanceIn as bigint, dec) : "—"}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs text-white/50">Token Out address</label>
                <input type="text" value={tokenOut} onChange={(e) => setTokenOut(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-sky-400"
                  placeholder="0x... (ERC20 token to receive)" />
                {isAddress(tokenOut) && (
                  <p className="text-xs text-white/40 mt-1">{symbolOut as string ?? "Loading..."}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-white/50">Amount In</label>
                  <input type="number" min="0" value={amountIn} onChange={(e) => setAmountIn(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-sky-400"
                    placeholder="0.0" />
                </div>
                <div>
                  <label className="text-xs text-white/50">Slippage (bps)</label>
                  <input type="number" min="0" max="1000" value={slippageBps} onChange={(e) => setSlippageBps(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-sky-400" />
                  <p className="text-xs text-white/30 mt-1">{(Number(slippageBps) / 100).toFixed(2)}% slippage</p>
                </div>
              </div>

              {preview && (
                <div className="bg-sky-400/5 border border-sky-400/20 rounded-xl p-3 text-sm space-y-1">
                  <p className="text-white/50">Expected out: <span className="text-sky-400 font-medium">{preview.out} {symbolOut as string ?? ""}</span></p>
                  <p className="text-white/50">Protocol fee: <span className="text-white">{preview.fee} {symbolIn as string ?? ""}</span></p>
                </div>
              )}

              <div className="flex gap-2">
                {needsApproval ? (
                  <button onClick={handleApprove} disabled={isPending || parsedAmountIn === 0n}
                    className="flex-1 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-black font-semibold py-2 rounded-xl transition-colors">
                    {isPending ? "..." : "① Approve"}
                  </button>
                ) : (
                  <button onClick={handleSwap} disabled={isPending || !validPath || parsedAmountIn === 0n}
                    className="flex-1 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-black font-semibold py-2 rounded-xl transition-colors">
                    {isPending ? "..." : "Swap"}
                  </button>
                )}
              </div>
              <p className="text-xs text-white/30 text-center">
                Requires a Uniswap V2 pair with liquidity on Sepolia for the selected tokens.
              </p>
            </div>
          </div>
        )}

        {/* Owner panel */}
        {isConnected && isOwner && (
          <div className="rounded-2xl border border-sky-400/30 bg-sky-400/5 p-6">
            <h2 className="font-semibold mb-4 text-sky-400">⚡ Owner Controls</h2>
            <div className="space-y-3">
              <div className="flex gap-2">
                <input type="number" min="0" max="500" value={newFeeBps} onChange={(e) => setNewFeeBps(e.target.value)}
                  className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-sky-400"
                  placeholder="New fee in bps (max 500)" />
                <button onClick={handleSetFee} disabled={isPending || !newFeeBps}
                  className="bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-black font-semibold px-5 py-2 rounded-xl transition-colors text-sm">
                  {isPending ? "..." : "Set Fee"}
                </button>
              </div>
              <div className="flex gap-2">
                <input type="text" value={newCollector} onChange={(e) => setNewCollector(e.target.value)}
                  className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-sky-400"
                  placeholder="New fee collector address" />
                <button onClick={handleSetCollector} disabled={isPending || !isAddress(newCollector)}
                  className="bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-black font-semibold px-5 py-2 rounded-xl transition-colors text-sm">
                  {isPending ? "..." : "Set Collector"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tx feedback */}
        {txMsg && (
          <div className="rounded-xl border border-green-400/30 bg-green-400/10 p-4 text-green-400 text-sm text-center">
            ✅ {txMsg}
          </div>
        )}
        {txHash && !isSuccess && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-white/50 text-center">
            Waiting for confirmation...{" "}
            <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" className="text-sky-400 underline">
              View on Etherscan
            </a>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-white/20 mt-8">
        Contract:{" "}
        <a href={`https://sepolia.etherscan.io/address/${BEST_SWAP_ADDRESS}`} target="_blank" className="underline hover:text-white/40">
          {BEST_SWAP_ADDRESS.slice(0, 6)}...{BEST_SWAP_ADDRESS.slice(-4)}
        </a>
      </p>
    </main>
  );
}
