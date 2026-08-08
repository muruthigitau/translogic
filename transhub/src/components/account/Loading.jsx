import { useEffect, useState } from "react";

const Loading = () => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 h-screen w-screen z-[999999999999] bg-white flex flex-col items-center justify-center overflow-hidden select-none">
      <style>{`
        @keyframes drift {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-10px) scale(1.01); }
        }
        @keyframes sweep {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes pulseSlow {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.45; }
        }
        @keyframes pulseSlower {
          0%, 100% { opacity: 0.12; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.08); }
        }
        @keyframes orbit {
          0% { transform: rotate(0deg) translateX(var(--r)) rotate(0deg); }
          100% { transform: rotate(360deg) translateX(var(--r)) rotate(-360deg); }
        }
        @keyframes orbitReverse {
          0% { transform: rotate(360deg) translateX(var(--r)) rotate(-360deg); }
          100% { transform: rotate(0deg) translateX(var(--r)) rotate(0deg); }
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes spinReverse {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes floatParticle {
          0%, 100% { transform: translate(0, 0); opacity: 0.15; }
          50% { transform: translate(var(--dx), var(--dy)); opacity: 0.6; }
        }
        @keyframes ringPulse {
          0% { transform: scale(0.7); opacity: 0.5; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes shimmerText {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes bounceDot {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
        @keyframes barGrow {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1); }
        }
        .animate-drift { animation: drift 6s ease-in-out infinite; }
        .animate-pulse-slow { animation: pulseSlow 3s ease-in-out infinite; }
        .animate-pulse-slower { animation: pulseSlower 5s ease-in-out infinite; }
      `}</style>

      {/* Ambient background glows */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(147,51,234,0.10)_0%,transparent_55%)] pointer-events-none animate-pulse-slow" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_80%,rgba(56,189,248,0.08)_0%,transparent_50%)] pointer-events-none animate-pulse-slower" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(147,51,234,0.06)_0%,transparent_65%)] pointer-events-none animate-pulse-slow" />

      {/* Floating ambient particles across the whole screen */}
      {Array.from({ length: 24 }).map((_, i) => {
        const top = (i * 37) % 100;
        const left = (i * 53) % 100;
        const size = 2 + (i % 4);
        const dur = 4 + (i % 6);
        const delay = (i * 220) % 3000;
        const dx = 10 + (i % 5) * 6;
        const dy = 8 + (i % 4) * 8;
        const hue = i % 2 === 0 ? "bg-purple-400/40" : "bg-sky-400/30";
        return (
          <div
            key={`p-${i}`}
            className={`absolute rounded-full ${hue} pointer-events-none`}
            style={{
              top: `${top}%`,
              left: `${left}%`,
              width: `${size}px`,
              height: `${size}px`,
              "--dx": `${dx}px`,
              "--dy": `-${dy}px`,
              animation: `floatParticle ${dur}s ease-in-out infinite`,
              animationDelay: `${delay}ms`,
            }}
          />
        );
      })}

      {/* Expanding ring pulses from center */}
      <div className="absolute left-1/2 top-1/2 pointer-events-none">
        {[0, 1, 2].map((i) => (
          <div
            key={`ring-${i}`}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-purple-400/20"
            style={{
              width: "140px",
              height: "140px",
              animation: "ringPulse 3.6s ease-out infinite",
              animationDelay: `${i * 1.2}s`,
            }}
          />
        ))}
      </div>

      {/* Orbiting satellites around center (behind the card, decorative) */}
      <div className="absolute left-1/2 top-1/2 w-0 h-0 pointer-events-none">
        <div
          className="absolute w-2 h-2 rounded-full bg-purple-400/60 shadow-[0_0_12px_2px_rgba(168,85,247,0.5)]"
          style={{
            "--r": "clamp(180px, 20vw, 420px)",
            animation: "orbit 9s linear infinite",
          }}
        />
        <div
          className="absolute w-1.5 h-1.5 rounded-full bg-sky-400/60 shadow-[0_0_10px_2px_rgba(56,189,248,0.5)]"
          style={{
            "--r": "clamp(240px, 27vw, 540px)",
            animation: "orbitReverse 13s linear infinite",
          }}
        />
        <div
          className="absolute w-1 h-1 rounded-full bg-fuchsia-400/50 shadow-[0_0_8px_2px_rgba(232,121,249,0.4)]"
          style={{
            "--r": "clamp(140px, 15vw, 320px)",
            animation: "orbit 6.5s linear infinite",
          }}
        />
      </div>

      <div className="w-full px-6 sm:px-12 lg:px-20 space-y-8 animate-drift relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Logo block with spinning ring + inner counter-spin accent */}
            <div className="w-14 h-14 bg-slate-800/80 rounded-2xl relative overflow-hidden border border-slate-700/50 shadow-2xl flex items-center justify-center">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-700/30 to-transparent -translate-x-full animate-[sweep_1.8s_infinite]" />
              <div
                className="absolute w-9 h-9 rounded-full border-2 border-transparent border-t-purple-400/70 border-r-purple-400/30"
                style={{ animation: "spin 1.4s linear infinite" }}
              />
              <div
                className="absolute w-5 h-5 rounded-full border-2 border-transparent border-b-sky-400/70"
                style={{ animation: "spinReverse 1.8s linear infinite" }}
              />
            </div>
            <div className="space-y-2.5">
              <div className="h-5 w-40 bg-slate-800/80 rounded-md relative overflow-hidden border border-slate-700/30">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-700/30 to-transparent -translate-x-full animate-[sweep_1.8s_infinite_100ms]" />
              </div>
              <div className="h-3.5 w-64 bg-slate-800/60 rounded-md relative overflow-hidden border border-slate-700/20">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-700/30 to-transparent -translate-x-full animate-[sweep_1.8s_infinite_200ms]" />
              </div>
            </div>
          </div>
          <div className="h-10 w-28 bg-slate-800/80 rounded-xl relative overflow-hidden border border-slate-700/40">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-700/30 to-transparent -translate-x-full animate-[sweep_1.8s_infinite_300ms]" />
          </div>
        </div>

        <div className="space-y-6 bg-slate-900/40 backdrop-blur-md rounded-2xl border border-slate-800 p-7 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] relative overflow-hidden">
          {/* subtle animated bar-graph accent in the corner of the card */}
          <div className="absolute top-4 right-5 flex items-end gap-1 h-6 opacity-60 pointer-events-none">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={`bar-${i}`}
                className="w-1 rounded-full bg-purple-400/50 origin-bottom"
                style={{
                  height: "100%",
                  animation: `barGrow ${0.9 + i * 0.15}s ease-in-out infinite`,
                  animationDelay: `${i * 120}ms`,
                }}
              />
            ))}
          </div>

          {[1, 2, 3, 4, 5].map((i) => {
            const delayOffset = i * 150;
            const randomWidth = 25 + ((i * 12) % 45);
            const randomInnerWidth = 15 + ((i * 7) % 35);

            return (
              <div key={i} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div
                    className="h-4 bg-slate-800/80 rounded-md relative overflow-hidden border border-slate-700/30"
                    style={{ width: `${randomWidth}%` }}
                  >
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-700/40 to-transparent -translate-x-full animate-[sweep_2s_infinite]"
                      style={{ animationDelay: `${delayOffset}ms` }}
                    />
                  </div>
                  <div className="h-3.5 w-14 bg-slate-800/60 rounded-md relative overflow-hidden border border-slate-700/20">
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-700/30 to-transparent -translate-x-full animate-[sweep_2s_infinite]"
                      style={{ animationDelay: `${delayOffset + 50}ms` }}
                    />
                  </div>
                </div>

                <div className="h-12 w-full bg-slate-950/60 border border-slate-800/80 rounded-xl relative overflow-hidden shadow-inner">
                  <div
                    className="absolute inset-y-0 left-0 bg-slate-800/30 border-r border-slate-700/20 rounded-l-xl"
                    style={{ width: `${randomInnerWidth}%` }}
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-500/10 to-transparent -translate-x-full animate-[sweep_1.5s_infinite]"
                    style={{ animationDelay: `${delayOffset + 100}ms` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between">
          {/* bouncing dots "processing" indicator */}
          <div className="flex items-center gap-1.5 pl-1">
            {[0, 1, 2].map((i) => (
              <div
                key={`dot-${i}`}
                className="w-1.5 h-1.5 rounded-full bg-purple-400/70"
                style={{
                  animation: "bounceDot 1.2s ease-in-out infinite",
                  animationDelay: `${i * 0.15}s`,
                }}
              />
            ))}
          </div>

          <div className="flex justify-end gap-4">
            <div className="h-11 w-24 bg-slate-800/80 rounded-xl relative overflow-hidden border border-slate-700/40">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-700/30 to-transparent -translate-x-full animate-[sweep_1.8s_infinite_400ms]" />
            </div>
            <div className="h-11 w-36 bg-slate-800/80 rounded-xl relative overflow-hidden border border-slate-700/40">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-700/30 to-transparent -translate-x-full animate-[sweep_1.8s_infinite_500ms]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Loading;
