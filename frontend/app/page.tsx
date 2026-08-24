"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { useState, useEffect } from "react";
import {
  BEST_SWAP_ADDRESS, ALPHA_TOKEN_ADDRESS, BETA_TOKEN_ADDRESS,
  BEST_SWAP_ABI, ERC20_ABI,
} from "./abi";

const TOKENS = {
  [ALPHA_TOKEN_ADDRESS]: { sym: "ALPHA", hue: "#ff7a1a", hi: "#ffd166" },
  [BETA_TOKEN_ADDRESS]: { sym: "BETA", hue: "#00e0ff", hi: "#7c5cff" },
} as const;

const fmt = (v?: bigint, d = 4) =>
  v === undefined ? "—" : Number(formatEther(v)).toLocaleString("en-US", { maximumFractionDigits: d });

/* ═════════ REACTOR VESSEL ═════════ */
function Vessel({
  side, sym, hue, hi, hot, balance, children,
}: {
  side: "src" | "dst"; sym: string; hue: string; hi: string;
  hot: boolean; balance?: bigint; children: React.ReactNode;
}) {
  const rods = 16;
  return (
    <div className="relative shrink-0">
      {/* heat shimmer above a live vessel */}
      {hot && (
        <div className="shimmer absolute -top-4 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full blur-md"
          style={{ background: hue, opacity: 0.35 }} />
      )}

      <div className={`vessel ${side === "src" ? "vessel-src" : "vessel-dst"} ${hot ? "hot" : ""}
        w-[236px] h-[236px] md:w-[268px] md:h-[268px] grid place-items-center`}>

        <svg viewBox="0 0 280 280" className="absolute inset-0 w-full h-full" aria-hidden>
          <defs>
            <radialGradient id={`glow-${side}`}>
              <stop offset="0%" stopColor={hi} stopOpacity="0.55" />
              <stop offset="60%" stopColor={hue} stopOpacity="0.18" />
              <stop offset="100%" stopColor={hue} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`steel-${side}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9aa3b2" />
              <stop offset="45%" stopColor="#3c4250" />
              <stop offset="100%" stopColor="#171a22" />
            </linearGradient>
          </defs>

          {/* criticality pulses */}
          {hot && [0, 1, 2].map((i) => (
            <circle key={i} className="crit" cx="140" cy="140" r="96" fill="none"
              stroke={hue} strokeWidth="1.5" style={{ animationDelay: `${i}s` }} />
          ))}

          {/* outer containment ring — segmented steel */}
          <circle cx="140" cy="140" r="132" fill="none" stroke={`url(#steel-${side})`} strokeWidth="7" />
          <g className="collar">
            {Array.from({ length: 24 }).map((_, i) => {
              const a = (i / 24) * Math.PI * 2;
              return <line key={i}
                x1={140 + Math.cos(a) * 127} y1={140 + Math.sin(a) * 127}
                x2={140 + Math.cos(a) * 137} y2={140 + Math.sin(a) * 137}
                stroke="#0b0d12" strokeWidth="3" />;
            })}
          </g>
          {/* bolt heads */}
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2 + 0.4;
            return <circle key={i} cx={140 + Math.cos(a) * 132} cy={140 + Math.sin(a) * 132}
              r="3.4" fill="#aab2c0" opacity="0.75" />;
          })}

          {/* inner shield */}
          <circle cx="140" cy="140" r="112" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
          <circle cx="140" cy="140" r="104" fill={`url(#glow-${side})`} />

          {/* fuel rod assembly */}
          <g className="collar-fast">
            {Array.from({ length: rods }).map((_, i) => {
              const a = (i / rods) * Math.PI * 2;
              return (
                <line key={i} className="rod"
                  x1={140 + Math.cos(a) * 62} y1={140 + Math.sin(a) * 62}
                  x2={140 + Math.cos(a) * 98} y2={140 + Math.sin(a) * 98}
                  stroke={hue} strokeWidth="2.4" strokeLinecap="round"
                  style={{ animationDelay: `${(i % 5) * 0.3}s` }} />
              );
            })}
          </g>

          {/* core well */}
          <circle cx="140" cy="140" r="58" fill="rgba(4,5,10,0.72)" stroke={hue} strokeOpacity="0.5" strokeWidth="1.5" />
        </svg>

        {/* readout inside the well */}
        <div className="relative text-center px-6 w-full">
          <p className="font-num text-[9px] tracking-[0.34em] text-white/40">
            {side === "src" ? "INTAKE" : "OUTFLOW"}
          </p>
          <p className="font-display text-xl font-extrabold mt-0.5" style={{ color: hue }}>{sym}</p>
          <div className="mt-1.5">{children}</div>
          <p className="font-num text-[9px] text-white/30 mt-1.5">RESERVE {fmt(balance, 2)}</p>
        </div>
      </div>
    </div>
  );
}

/* ═════════ COOLANT PIPE ═════════ */
function Pipe({ flowing, from, to, onFlip }: {
  flowing: boolean; from: string; to: string; onFlip: () => void;
}) {
  return (
    <div className="relative flex-1 w-full lg:w-auto flex items-center justify-center py-4 lg:py-0 min-h-[92px]">
      <svg viewBox="0 0 260 92" className="w-full max-w-[260px] h-[92px] rotate-90 lg:rotate-0" aria-hidden>
        <defs>
          {/* cylindrical shading: light along the top, dark at the bottom */}
          <linearGradient id="tube" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#171b24" />
            <stop offset="26%" stopColor="#8e97a8" />
            <stop offset="52%" stopColor="#4a5262" />
            <stop offset="100%" stopColor="#10131a" />
          </linearGradient>
          <linearGradient id="bore" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#04050a" />
            <stop offset="50%" stopColor="#0a0d16" />
            <stop offset="100%" stopColor="#04050a" />
          </linearGradient>
          <linearGradient id="fluid" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
          <clipPath id="boreClip">
            <rect x="14" y="38" width="232" height="16" rx="8" />
          </clipPath>
        </defs>

        {/* tube body */}
        <rect x="10" y="30" width="240" height="32" rx="16" fill="url(#tube)" />
        {/* specular highlight */}
        <rect x="18" y="34" width="224" height="4" rx="2" fill="#fff" opacity="0.16" />
        {/* inner bore */}
        <rect x="14" y="38" width="232" height="16" rx="8" fill="url(#bore)" />

        {/* coolant stream */}
        <line x1="18" y1="46" x2="242" y2="46" stroke="url(#fluid)" strokeWidth="9"
          strokeLinecap="round" className={flowing ? "coolant" : "coolant-idle"} />

        {/* bubbles carried along the bore */}
        {flowing && (
          <g clipPath="url(#boreClip)">
            {[0, 1, 2, 3].map((i) => (
              <circle key={i} className="bubble" cx="10" cy={42 + (i % 3) * 4} r={1.6 + (i % 2)}
                fill="#fff" opacity="0.5" style={{ animationDelay: `${i * 0.55}s` }} />
            ))}
          </g>
        )}

        {/* flanges */}
        {[10, 244].map((x) => (
          <g key={x}>
            <rect x={x - 4} y="22" width="12" height="48" rx="3" fill="url(#tube)" />
            <rect x={x - 4} y="22" width="12" height="48" rx="3" fill="none" stroke="#0b0d12" strokeWidth="1" />
          </g>
        ))}
        {/* flange bolts */}
        {[10, 244].map((x) =>
          [28, 46, 64].map((y) => <circle key={`${x}-${y}`} cx={x + 2} cy={y} r="1.7" fill="#aab2c0" opacity="0.8" />)
        )}
      </svg>

      {/* valve wheel */}
      <button onClick={onFlip} aria-label="Reverse flow direction"
        className="valve absolute grid place-items-center w-14 h-14 rounded-full"
        style={{ background: "radial-gradient(circle at 40% 35%, #39404f, #12151c)", border: "2px solid #59616f" }}>
        <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return <line key={i} x1={20 + Math.cos(a) * 6} y1={20 + Math.sin(a) * 6}
              x2={20 + Math.cos(a) * 15} y2={20 + Math.sin(a) * 15}
              stroke="#aab2c0" strokeWidth="2.6" strokeLinecap="round" />;
          })}
          <circle cx="20" cy="20" r="16" fill="none" stroke="#7b8494" strokeWidth="2" />
          <circle cx="20" cy="20" r="5" fill="#59616f" />
        </svg>
      </button>
    </div>
  );
}

export default function Home() {
  const { address, isConnected } = useAccount();
  const [tokenIn, setTokenIn] = useState<string>(ALPHA_TOKEN_ADDRESS);
  const [amount, setAmount] = useState("10");
  const [slippage, setSlippage] = useState("50");

  const tokenOut = tokenIn === ALPHA_TOKEN_ADDRESS ? BETA_TOKEN_ADDRESS : ALPHA_TOKEN_ADDRESS;
  const inMeta = TOKENS[tokenIn as keyof typeof TOKENS];
  const outMeta = TOKENS[tokenOut as keyof typeof TOKENS];
  const amtWei = amount && Number(amount) > 0 ? parseEther(amount) : 0n;

  const { data: feeBps } = useReadContract({
    address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "feeBps",
  });
  const { data: balIn, refetch: rIn } = useReadContract({
    address: tokenIn as `0x${string}`, abi: ERC20_ABI, functionName: "balanceOf",
    args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: balOut, refetch: rOut } = useReadContract({
    address: tokenOut as `0x${string}`, abi: ERC20_ABI, functionName: "balanceOf",
    args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: allowance, refetch: rAllow } = useReadContract({
    address: tokenIn as `0x${string}`, abi: ERC20_ABI, functionName: "allowance",
    args: address ? [address, BEST_SWAP_ADDRESS] : undefined, query: { enabled: !!address },
  });
  const { data: preview } = useReadContract({
    address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "previewSwap",
    args: [amtWei, [tokenIn as `0x${string}`, tokenOut as `0x${string}`]],
    query: { enabled: amtWei > 0n, refetchInterval: 10000 },
  });

  const expectedOut = (preview as readonly [bigint, bigint] | undefined)?.[0];
  const feeAmt = (preview as readonly [bigint, bigint] | undefined)?.[1];
  const minOut = expectedOut !== undefined
    ? expectedOut - (expectedOut * BigInt(slippage || "0")) / 10000n : undefined;
  const rate = expectedOut !== undefined && amtWei > 0n
    ? Number(formatEther(expectedOut)) / Number(formatEther(amtWei)) : undefined;

  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isLoading: isMining, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const busy = isPending || isMining;
  useEffect(() => {
    if (isSuccess) { rIn(); rOut(); rAllow(); reset(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuccess]);

  const needsApproval = allowance !== undefined && amtWei > 0n && (allowance as bigint) < amtWei;
  const insufficient = balIn !== undefined && amtWei > (balIn as bigint);
  const flowing = amtWei > 0n && !insufficient;

  const approve = () =>
    writeContract({
      address: tokenIn as `0x${string}`, abi: ERC20_ABI, functionName: "approve",
      args: [BEST_SWAP_ADDRESS, amtWei],
    });
  const doSwap = () =>
    writeContract({
      address: BEST_SWAP_ADDRESS, abi: BEST_SWAP_ABI, functionName: "swap",
      args: [amtWei, BigInt(slippage || "0"),
        [tokenIn as `0x${string}`, tokenOut as `0x${string}`],
        BigInt(Math.floor(Date.now() / 1000) + 1200)],
    });

  return (
    <div className="relative min-h-dvh">
      <div className="chamber" />

      <div className="relative z-10 min-h-dvh flex flex-col">
        <header className="flex items-center justify-between gap-6 px-5 md:px-10 py-5">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">
              Best<span style={{ color: "var(--molten)" }}>Swap</span>
            </h1>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="hazard w-9 h-2 rounded-sm" />
              <p className="font-num text-[10px] tracking-[0.22em] text-white/35">
                REACTOR · UNISWAP V2 · SEPOLIA
              </p>
            </div>
          </div>
          <ConnectButton />
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-5 md:px-10 py-8">
          {!isConnected ? (
            <div className="text-center max-w-lg">
              <h2 className="font-display text-4xl md:text-5xl font-extrabold leading-[1.06]">
                Two cores.<br />
                <span style={{ color: "var(--molten)" }}>One</span> conversion loop.
              </h2>
              <p className="text-white/45 mt-5 leading-relaxed">
                The contract draws your tokens in, skims its fee, computes a minimum output from
                live reserves, and routes the reaction through Uniswap V2 — one transaction.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col lg:flex-row items-center gap-4 lg:gap-0 w-full max-w-5xl">
                <Vessel side="src" sym={inMeta.sym} hue={inMeta.hue} hi={inMeta.hi}
                  hot={flowing} balance={balIn as bigint}>
                  <input type="number" min="0" step="1" value={amount}
                    onChange={(e) => setAmount(e.target.value)} placeholder="0"
                    className="w-full bg-transparent text-center font-num text-[26px] font-bold tabular focus:outline-none placeholder:text-white/15"
                    style={{ color: insufficient ? "#fb7185" : "#fff" }} />
                </Vessel>

                <Pipe flowing={flowing} from={inMeta.hue} to={outMeta.hue}
                  onFlip={() => setTokenIn(tokenOut)} />

                <Vessel side="dst" sym={outMeta.sym} hue={outMeta.hue} hi={outMeta.hi}
                  hot={flowing} balance={balOut as bigint}>
                  <p className="font-num text-[26px] font-bold tabular"
                    style={{ color: expectedOut ? outMeta.hue : "rgba(255,255,255,0.18)" }}>
                    {expectedOut !== undefined ? fmt(expectedOut, 3) : "0"}
                  </p>
                </Vessel>
              </div>

              {/* instrument panel */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 w-full max-w-4xl mt-9">
                {[
                  { k: "CONVERSION RATE", v: rate ? `1 : ${rate.toFixed(4)}` : "—" },
                  { k: `PROTOCOL SKIM · ${feeBps ? Number(feeBps) / 100 : "—"}%`, v: feeAmt !== undefined ? fmt(feeAmt, 4) : "—" },
                  { k: "MIN OUTFLOW", v: minOut !== undefined ? fmt(minOut, 3) : "—" },
                  { k: "SLIPPAGE LIMIT", v: `${(Number(slippage) / 100).toFixed(2)}%` },
                ].map((r) => (
                  <div key={r.k} className="readout rounded-xl px-4 py-3">
                    <p className="font-num text-[9px] tracking-[0.14em] text-white/35 truncate">{r.k}</p>
                    <p className="font-num text-base font-bold tabular mt-1">{r.v}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 mt-5">
                <span className="font-num text-[10px] tracking-[0.18em] text-white/35">TOLERANCE</span>
                {["10", "50", "100", "300"].map((s) => (
                  <button key={s} onClick={() => setSlippage(s)}
                    className={`font-num text-[11px] px-3 py-1.5 rounded-lg border transition-colors ${
                      slippage === s ? "border-white/45 text-white bg-white/10"
                        : "border-white/10 text-white/40 hover:text-white hover:border-white/25"}`}>
                    {Number(s) / 100}%
                  </button>
                ))}
              </div>

              <div className="w-full max-w-md mt-7">
                {insufficient ? (
                  <button disabled className="w-full py-4 rounded-xl font-display font-bold border border-rose-400/40 text-rose-300">
                    Insufficient {inMeta.sym} in reserve
                  </button>
                ) : needsApproval ? (
                  <button onClick={approve} disabled={busy || amtWei === 0n}
                    className="w-full py-4 rounded-xl font-display font-bold border transition-colors disabled:opacity-35 hover:bg-white/5"
                    style={{ borderColor: inMeta.hue, color: inMeta.hue }}>
                    {busy ? "CONFIRMING…" : `1 · AUTHORIZE ${inMeta.sym} INTAKE`}
                  </button>
                ) : (
                  <button onClick={doSwap} disabled={busy || amtWei === 0n}
                    className="exec w-full py-4 rounded-xl font-display font-extrabold tracking-wide uppercase disabled:opacity-35">
                    {busy ? "REACTION RUNNING…" : `Start reaction · ${amount || 0} ${inMeta.sym}`}
                  </button>
                )}
                {txHash && !isSuccess && (
                  <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noreferrer"
                    className="block text-center font-num text-[10px] tracking-[0.16em] mt-3"
                    style={{ color: outMeta.hue }}>
                    ◆ AWAITING CONFIRMATION — VIEW TX
                  </a>
                )}
              </div>
            </>
          )}
        </main>

        <footer className="px-5 md:px-10 pb-7 flex flex-wrap items-center justify-between gap-3">
          <p className="font-num text-[10px] tracking-[0.16em] text-white/25">
            MIN OUTPUT ENFORCED ON-CHAIN · NO CUSTODY
          </p>
          <a href={`https://sepolia.etherscan.io/address/${BEST_SWAP_ADDRESS}`} target="_blank" rel="noreferrer"
            className="font-num text-[10px] tracking-[0.16em] text-white/25 hover:text-white/55 transition-colors">
            {BEST_SWAP_ADDRESS.slice(0, 10)}…{BEST_SWAP_ADDRESS.slice(-8)}
          </a>
        </footer>
      </div>
    </div>
  );
}
