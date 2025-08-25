import React, { useEffect, useRef, useState, useLayoutEffect } from "react";
import { motion } from "framer-motion";
import { QRCodeCanvas } from "qrcode.react";

// Concrete component alias avoids invalid element type (#130)
const QRCode = QRCodeCanvas;

// -----------------------------------------------------------------------------
// Config
// -----------------------------------------------------------------------------
const PROJECT = {
  name: "9MOONS",
  ticker: "$9MOONS",
  pumpfunUrl:
    "https://pump.fun/coin/5xZvc5ZVLQk96vJ5R4uFNwwXM5E7eybepPG2CdLPpump",
  donation: "3AxfT47ztfL7GPRH3cYLfYRow8FChg4nQrXnik9sMq6a",
  tagline: "From womb to moon",
  description:
    "9MOONS is a community memecoin on Solana inspired by growth and momentum. Nine months brings life and we bring moonshots. Help us grow the community and enjoy the ride.",
};

// -----------------------------------------------------------------------------
// Error Boundary — shows readable error instead of blank screen
// -----------------------------------------------------------------------------
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, err: null };
  }
  static getDerivedStateFromError(err) {
    return { hasError: true, err };
  }
  componentDidCatch(err, info) {
    console.error("9MOONS UI error:", err, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-red-300 p-6">
          <h1 className="text-2xl font-bold mb-2">Render error</h1>
          <p className="mb-4">This safe fallback appears so we can debug instead of a blank page.</p>
          <pre className="whitespace-pre-wrap text-xs bg-zinc-900 p-3 rounded">{String(this.state.err)}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// -----------------------------------------------------------------------------
// Starfield — create stars inside the effect (no cross-hook deps)
// -----------------------------------------------------------------------------
function Starfield() {
  const canvasRef = useRef(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Create stars locally each mount to avoid memo/deps issues
    const stars = Array.from({ length: 250 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: Math.random(),
      s: Math.random() * 1.2 + 0.2,
    }));

    const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      if (ctx.setTransform) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const loop = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      for (const st of stars) {
        const x = st.x * w;
        const y = st.y * h;
        ctx.globalAlpha = 0.2 + st.z * 0.8;
        ctx.beginPath();
        ctx.arc(x, y, st.s, 0, Math.PI * 2);
        ctx.fill();
        st.y += 0.0006 + st.z * 0.0008;
        if (st.y > 1) st.y = 0;
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-9m-starfield
      className="fixed inset-0 -z-10 bg-gradient-to-b from-black via-zinc-900 to-black"
      aria-hidden="true"
    />
  );
}

// -----------------------------------------------------------------------------
// Orbiting moons
// -----------------------------------------------------------------------------
function OrbitingMoons() {
  const moons = new Array(9).fill(null);
  return (
    <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
      <style>{`@keyframes spin { from {transform: rotate(0)} to {transform: rotate(360deg)} }`}</style>
      {moons.map((_, i) => (
        <div
          key={i}
          className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2"
          style={{ filter: "drop-shadow(0 0 12px rgba(180,180,255,0.35))", animation: `spin ${40 + i * 8}s linear infinite` }}
        >
          <div
            className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full bg-white/90"
            style={{ boxShadow: "0 0 18px rgba(255,255,200,0.8)" }}
          />
        </div>
      ))}
    </div>
  );
}

function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="w-full">
      <div className="text-zinc-300 text-sm mb-1">{label}</div>
      <div className="flex items-stretch gap-2">
        <input
          readOnly
          value={value}
          className="flex-1 rounded-xl bg-zinc-900/70 border border-zinc-700 px-3 py-2 text-zinc-100 text-sm focus:outline-none"
        />
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            } catch {}
          }}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 active:scale-[0.99]"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

function GlowCard({ children }) {
  return (
    <div className="relative rounded-2xl border border-white/10 bg-white/5 p-5 shadow-[0_0_40px_rgba(99,102,241,0.15)] backdrop-blur">
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/10" />
      {children}
    </div>
  );
}

// -----------------------------------------------------------------------------
// App
// -----------------------------------------------------------------------------
export default function App() {
  const [qrSize, setQrSize] = useState(164);
  const qrRef = useRef(null);

  useEffect(() => {
    const onResize = () => setQrSize(window.innerWidth < 420 ? 140 : 164);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <ErrorBoundary>
      <div className="min-h-screen text-zinc-100 antialiased selection:bg-indigo-500/40 selection:text-white">
        <Starfield />
        <OrbitingMoons />

        {/* Header */}
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-indigo-500 via-fuchsia-500 to-amber-400 shadow-[0_0_25px_rgba(168,85,247,0.6)]" />
            <div className="text-xl font-extrabold tracking-wide">9MOONS</div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://pump.fun/coin/5xZvc5ZVLQk96vJ5R4uFNwwXM5E7eybepPG2CdLPpump"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold hover:bg-indigo-500"
            >
              Buy on Pumpfun
            </a>
          </div>
        </header>

        {/* Hero */}
        <main className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-6 pb-20 pt-4 md:grid-cols-2">
          <section className="flex flex-col items-start justify-center gap-6">
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-5xl font-extrabold leading-tight md:text-6xl"
            >
              9MOONS <span className="text-indigo-400">$9MOONS</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.6 }}
              className="max-w-xl text-lg text-zinc-300"
            >
              9MOONS is a community memecoin on Solana inspired by growth and momentum. Nine months brings life and we bring moonshots. Help us grow the community and enjoy the ride.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.6 }}
              className="flex flex-wrap items-center gap-3"
            >
              <a
                href="https://pump.fun/coin/5xZvc5ZVLQk96vJ5R4uFNwwXM5E7eybepPG2CdLPpump"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl bg-indigo-600 px-5 py-3 text-base font-bold hover:bg-indigo-500"
              >
                Visit on Pumpfun
              </a>
              <button
                className="rounded-2xl border border-zinc-600 bg-zinc-900/70 px-5 py-3 text-base font-semibold hover:border-zinc-400"
                onClick={() => {
                  const el = document.getElementById("donate");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Donate to support
              </button>
            </motion.div>

            <div className="text-sm text-zinc-400">
              From womb to moon • Built on Solana • Community first
            </div>
          </section>

          {/* Fun visual card */}
          <section className="flex items-center justify-center">
            <GlowCard>
              <div className="relative flex flex-col items-center gap-4">
                <div className="text-center text-xl font-bold text-zinc-200">
                  Nine Moons in motion
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {new Array(9).fill(0).map((_, i) => (
                    <div
                      key={i}
                      className="h-16 w-16 rounded-full bg-gradient-to-tr from-zinc-300 via-white to-zinc-200 shadow-[0_0_18px_rgba(250,250,210,0.7)]"
                      style={{ animation: `pulse ${1.8 + i * 0.1}s ease-in-out infinite` }}
                      aria-label={`moon ${i + 1}`}
                    />
                  ))}
                </div>
                <style>{`
                  @keyframes pulse { 0%,100%{ transform: scale(1);} 50%{ transform: scale(1.07);} }
                `}</style>
              </div>
            </GlowCard>
          </section>
        </main>

        {/* Donation section */}
        <section id="donate" className="mx-auto w-full max-w-6xl px-6 pb-24">
          <div className="mb-6 text-2xl font-extrabold">Support the launch</div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <GlowCard>
              <div className="flex h-full flex-col items-start gap-4">
                <div className="text-lg font-semibold">Donation address</div>
                <CopyField label="Solana address" value="3AxfT47ztfL7GPRH3cYLfYRow8FChg4nQrXnik9sMq6a" />
                <div className="text-xs text-zinc-400">
                  You can send SOL or SPL tokens supported by your wallet.
                </div>
              </div>
            </GlowCard>

            <GlowCard>
              <div className="flex h-full flex-col items-center gap-4">
                <div className="text-lg font-semibold">QR code</div>
                <div id="qrwrap" ref={qrRef} className="rounded-2xl bg-white p-3">
                  <QRCode value="3AxfT47ztfL7GPRH3cYLfYRow8FChg4nQrXnik9sMq6a" size={qrSize} includeMargin={false} />
                </div>
                <button
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold hover:bg-indigo-500"
                  onClick={() => {
                    const canvas = qrRef.current?.querySelector("canvas");
                    if (!canvas) return;
                    const link = document.createElement("a");
                    link.href = canvas.toDataURL("image/png");
                    link.download = "9moons_donation_qr.png";
                    link.click();
                  }}
                >
                  Download QR
                </button>
              </div>
            </GlowCard>

            <GlowCard>
              <div className="flex h-full flex-col gap-3">
                <div className="text-lg font-semibold">Links</div>
                <a
                  href="https://pump.fun/coin/5xZvc5ZVLQk96vJ5R4uFNwwXM5E7eybepPG2CdLPpump"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-indigo-500/40 bg-indigo-600/20 px-4 py-3 text-indigo-200 hover:bg-indigo-600/30"
                >
                  Open 9MOONS on Pumpfun
                </a>
                <button
                  className="rounded-lg border border-zinc-600 bg-zinc-900/70 px-4 py-3 text-zinc-200 hover:border-zinc-400"
                  onClick={() => {
                    const burst = document.createElement("div");
                    burst.className =
                      "pointer-events-none fixed inset-0 z-50 animate-[fadeout_1200ms_ease_forwards]";
                    burst.innerHTML =
                      '<div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-6xl">🌕</div>';
                    document.body.appendChild(burst);
                    setTimeout(() => burst.remove(), 1300);
                  }}
                >
                  Launch moon burst
                </button>
                <style>{`
                  @keyframes fadeout { from { opacity: 1; } to { opacity: 0; } }
                `}</style>
              </div>
            </GlowCard>
          </div>
        </section>

        {/* Fun section */}
        <section className="mx-auto w-full max-w-6xl px-6 pb-24">
          <div className="mb-6 text-2xl font-extrabold">Play zone</div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <GlowCard>
              <div className="flex flex-col gap-4">
                <div className="text-lg font-semibold">Typewriter chant</div>
                <Typewriter lines={["From womb to moon", "Believe in the cycle", "Nine moons align"]} />
              </div>
            </GlowCard>
            <GlowCard>
              <div className="flex flex-col gap-4">
                <div className="text-lg font-semibold">Mini game</div>
                <MiniGame />
              </div>
            </GlowCard>
          </div>
        </section>

        {/* Diagnostics / Test cases */}
        <section className="mx-auto w/full max-w-6xl px-6 pb-24">
          <div className="mb-4 text-2xl font-extrabold">Diagnostics</div>
          <Diagnostics />
        </section>

        {/* Footer */}
        <footer className="mx-auto w/full max-w-6xl px-6 pb-12 text-sm text-zinc-400">
          <div className="mb-2">9MOONS $9MOONS</div>
          <div className="mb-2">
            All links open in a new tab for safety. This is a playful community project. Do your own research and use a wallet you trust.
          </div>
          <div>© {new Date().getFullYear()} 9MOONS</div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}

function Typewriter({ lines }) {
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [dir, setDir] = useState("fwd");

  useEffect(() => {
    const full = lines[i % lines.length];
    const timer = setTimeout(() => {
      if (dir === "fwd") {
        if (text.length < full.length) setText(full.slice(0, text.length + 1));
        else setDir("back");
      } else {
        if (text.length > 0) setText(full.slice(0, text.length - 1));
        else {
          setDir("fwd");
          setI((p) => (p + 1) % lines.length);
        }
      }
    }, dir === "fwd" ? 60 : 25);
    return () => clearTimeout(timer);
  }, [text, dir, i, lines]);

  return (
    <div className="min-h-[2.5rem] rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-3 font-mono text-lg text-zinc-200">
      {text}
      <span className="animate-pulse">▍</span>
    </div>
  );
}

function MiniGame() {
  const [score, setScore] = useState(0);
  const [target, setTarget] = useState({ x: 50, y: 50 });

  function randomize() {
    setTarget({ x: Math.random() * 90 + 5, y: Math.random() * 60 + 10 });
  }

  useEffect(() => {
    randomize();
  }, []);

  return (
    <div>
      <div className="mb-2 text-sm text-zinc-400">
        Click the moon to score points. Each click moves it to a new location.
      </div>
      <div
        className="relative h-64 w-full overflow-hidden rounded-xl border border-zinc-700 bg-gradient-to-br from-zinc-950 to-zinc-900"
      >
        <button
          className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-zinc-300 via-white to-zinc-200 shadow-[0_0_18px_rgba(250,250,210,0.7)]"
          style={{ left: `${target.x}%`, top: `${target.y}%` }}
          onClick={() => {
            setScore((s) => s + 1);
            randomize();
          }}
          aria-label="moon"
        />
      </div>
      <div className="mt-3 text-sm">Score: {score}</div>
    </div>
  );
}

function Diagnostics() {
  const [tests, setTests] = useState([
    { name: "Donation address present", pass: false },
    { name: "Pumpfun URL valid", pass: false },
    { name: "Starfield canvas mounted", pass: false },
    { name: "QR component available", pass: false },
    // extra tests (added, not changing originals)
    { name: "Pumpfun link opens in new tab", pass: false },
    { name: "QR canvas present", pass: false },
  ]);

  useEffect(() => {
    const compute = () => {
      const next = [];
      next.push({
        name: "Donation address present",
        pass: typeof PROJECT.donation === "string" && PROJECT.donation.length > 30,
      });
      next.push({
        name: "Pumpfun URL valid",
        pass: /^https:\/\/pump\.fun\/coin\//.test(PROJECT.pumpfunUrl),
      });
      next.push({
        name: "Starfield canvas mounted",
        pass: !!document.querySelector("canvas[data-9m-starfield]"),
      });
      next.push({
        name: "QR component available",
        pass: !!QRCode,
      });
      // Extra tests
      const link = document.querySelector('a[href^="https://pump.fun/coin/"]');
      next.push({
        name: "Pumpfun link opens in new tab",
        pass: !!link && link.getAttribute("target") === "_blank",
      });
      const qr = document.querySelector("#donate canvas");
      next.push({ name: "QR canvas present", pass: !!qr });

      setTests(next);
    };
    compute();
    const t = setTimeout(compute, 60);
    const id = setInterval(compute, 1000);
    window.addEventListener("resize", compute);
    return () => {
      clearTimeout(t);
      clearInterval(id);
      window.removeEventListener("resize", compute);
    };
  }, []);

  return (
    <div className="relative rounded-2xl border border-white/10 bg-white/5 p-5 shadow-[0_0_40px_rgba(99,102,241,0.15)] backdrop-blur">
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/10" />
      <div className="flex flex-col gap-2">
        {tests.map((t, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <div>{t.name}</div>
            <div className={t.pass ? "text-emerald-400" : "text-rose-400"}>
              {t.pass ? "PASS" : "FAIL"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
