import React, { useRef, useState } from 'react';
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValueEvent,
  AnimatePresence,
} from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { AshSmokeCanvas } from './AshSmokeCanvas';

interface ScrollViaductHeroProps {
  onOpenAuth: (page: 'login' | 'signup') => void;
  onOpenDemoDashboard: () => void;
  onJumpToOverview: () => void;
}

interface StationDef {
  id: number;
  num: string;
  label: string;
  color: string;
  trackX: number;
  threshold: number;
}

const STATIONS: StationDef[] = [
  { id: 0, num: '01', label: 'Observe', color: '#0EA5B7', trackX: 210, threshold: 0.02 },
  { id: 1, num: '02', label: 'Understand', color: '#7256E8', trackX: 470, threshold: 0.10 },
  { id: 2, num: '03', label: 'Govern', color: '#D97706', trackX: 730, threshold: 0.18 },
  { id: 3, num: '04', label: 'Approve', color: '#E11D48', trackX: 990, threshold: 0.26 },
  { id: 4, num: '05', label: 'Improve', color: '#65A30D', trackX: 1250, threshold: 0.33 },
];

const ARCH_CENTERS = [80, 240, 400, 560, 720, 880, 1040, 1200, 1360];

interface PlatformSignboardProps {
  index: number;
  platformNum: string;
  label: string;
  headline: string;
  hint: string;
  accent: string;
}

const PlatformSignboard: React.FC<PlatformSignboardProps> = ({
  index,
  platformNum,
  label,
  headline,
  hint,
  accent,
}) => (
  <motion.div
    animate={{ rotate: [-0.55, 0.55, -0.55] }}
    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: index * 0.35 }}
    style={{ transformOrigin: '50% -180px' }}
    className="relative flex flex-col items-center w-[min(90vw,36rem)]"
  >
    {/* Twin wrought-iron hanging chains/rods extending up into the smoky canopy */}
    <div className="pointer-events-none w-[74%] flex items-end justify-between -mb-1.5 relative z-0">
      {[0, 1].map((side) => (
        <div key={side} className="flex flex-col items-center">
          <div className="w-[3px] h-40 bg-gradient-to-b from-[#2A2018]/10 via-[#2A2018]/75 to-[#1E1610]" />
          <div className="w-4 h-4 -mt-1 rounded-full border-[3px] border-[#2B2118] bg-[#C89B49] shadow-sm" />
        </div>
      ))}
    </div>

    {/* Carved Dark Walnut Wooden Signboard Frame */}
    <div
      className="relative z-10 w-full rounded-xl p-[10px] sm:p-[12px] shadow-[0_28px_60px_-14px_rgba(24,18,13,0.52),0_4px_14px_rgba(24,18,13,0.3)] border border-[#1B140E]"
      style={{
        background:
          'linear-gradient(180deg, #5A402C 0%, #3F2C1E 48%, #2C1E14 100%)',
      }}
    >
      {/* Subtle horizontal timber grain texture overlay */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl opacity-30"
        style={{
          backgroundImage:
            'repeating-linear-gradient(180deg, rgba(255,235,205,0.08) 0px, rgba(255,235,205,0.08) 1px, transparent 1px, transparent 6px)',
        }}
      />

      {/* 4 riveted brass corner bolts */}
      {[
        'top-2 left-2',
        'top-2 right-2',
        'bottom-2 left-2',
        'bottom-2 right-2',
      ].map((pos) => (
        <span
          key={pos}
          className={`pointer-events-none absolute ${pos} w-2.5 h-2.5 rounded-full border border-[#5B3F16] shadow-inner`}
          style={{
            background: 'radial-gradient(circle at 35% 30%, #F7DF9C 0%, #C89B49 58%, #7C5A22 100%)',
          }}
        />
      ))}

      {/* Inner warm vintage enamel signboard plate */}
      <div
        className="relative rounded-lg px-6 py-7 sm:px-10 sm:py-9 text-center border border-[#C89B49]/70 shadow-[inset_0_2px_10px_rgba(43,33,24,0.16)]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 24%, #FFFDF8 0%, #F6F0E3 68%, #E9DFCC 100%)',
        }}
      >
        {/* Inner fine brass hairline inset */}
        <div className="pointer-events-none absolute inset-1.5 rounded border border-[#8A6A4E]/28" />

        {/* Platform Enamel Tag with Glowing Signal Lamp */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2B2118] text-[#FAF5EB] shadow-sm mb-4">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
          />
          <span className="font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] uppercase">
            Platform {platformNum} · {label}
          </span>
        </div>

        {/* Main carved serif platform headline */}
        <h2
          className="font-display font-semibold tracking-[-0.03em] leading-[1.08] text-[#231B14]"
          style={{ fontSize: 'clamp(1.75rem, 4.1vw, 3rem)', textWrap: 'balance' }}
        >
          {headline}
        </h2>

        {/* Bottom vintage brass destination progress strip */}
        <div className="mt-5 pt-4 border-t border-[#D7CBB6]/80 flex items-center justify-between gap-4 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.12em] text-[#7A6048]">
          <span>{hint}</span>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((dotIdx) => (
              <span
                key={dotIdx}
                className="rounded-full transition-colors"
                style={{
                  width: dotIdx === index ? 16 : 6,
                  height: 6,
                  backgroundColor: dotIdx === index ? accent : dotIdx < index ? '#8A6A4E' : '#D5C8B3',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>

    {/* Subtle lower hanging lip / wooden underside trim shadow */}
    <div className="pointer-events-none w-[92%] h-2.5 -mt-0.5 rounded-b-lg bg-[#1A130E]/75 blur-[1px]" />
  </motion.div>
);

export const ScrollViaductHero: React.FC<ScrollViaductHeroProps> = ({
  onOpenAuth,
  onOpenDemoDashboard,
  onJumpToOverview,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [activeStationIdx, setActiveStationIdx] = useState(0);
  const [progress, setProgress] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    mass: 0.5,
  });

  // 1) Train crosses the ENTIRE viaduct from left to right (0 -> 0.36)
  const trainX = useTransform(smooth, [0, 0.36, 0.48], [-120, 840, 895]);
  const wheelRotation = useTransform(smooth, [0, 0.38], [0, 1860]);
  const rodOffsetX = useTransform(wheelRotation, (deg) => Math.cos((deg * Math.PI) / 180) * 6.2);
  const rodOffsetY = useTransform(wheelRotation, (deg) => Math.sin((deg * Math.PI) / 180) * 6.2);

  // 2) After train reaches the end (0.36+), smooth cinematic push toward the locomotive as ash smoke billows full-screen
  const cameraScale = useTransform(smooth, [0, 0.35, 0.48, 0.85, 1], [1, 1, 1.45, 1.9, 2.05]);
  const cameraY = useTransform(smooth, [0, 0.35, 0.48, 0.85, 1], [0, 0, 38, 72, 86]);
  const cameraOriginX = useTransform(smooth, [0, 0.35, 0.50], [50, 74, 74]);

  // Header & station pills fade cleanly out BEFORE zoom begins so nothing blurs or overlaps
  const headerOpacity = useTransform(smooth, [0, 0.30, 0.37], [1, 1, 0]);
  const headerY = useTransform(smooth, [0, 0.30, 0.37], [0, 0, -20]);
  const viaductOpacity = useTransform(smooth, [0, 0.37, 0.47], [1, 1, 0]);

  // 3) Slow, unhurried hanging wooden platform signboards inside the swirling ash smoke
  const beat1Opacity = useTransform(smooth, [0.43, 0.47, 0.54, 0.58], [0, 1, 1, 0]);
  const beat1Y = useTransform(smooth, [0.43, 0.47, 0.54, 0.58], [-54, 0, 0, 36]);

  const beat2Opacity = useTransform(smooth, [0.57, 0.61, 0.68, 0.72], [0, 1, 1, 0]);
  const beat2Y = useTransform(smooth, [0.57, 0.61, 0.68, 0.72], [-54, 0, 0, 36]);

  const beat3Opacity = useTransform(smooth, [0.71, 0.75, 0.82, 0.86], [0, 1, 1, 0]);
  const beat3Y = useTransform(smooth, [0.71, 0.75, 0.82, 0.86], [-54, 0, 0, 36]);

  // Clean arrival into Grand Station (0.85 -> 1.0)
  const arrivalOpacity = useTransform(smooth, [0.85, 0.92, 1], [0, 1, 1]);
  const arrivalScale = useTransform(smooth, [0.85, 0.93, 1], [0.96, 1, 1]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    setProgress(latest);
    const crossing = Math.min(1, latest / 0.36);
    const idx = Math.min(STATIONS.length - 1, Math.max(0, Math.floor(crossing * STATIONS.length)));
    if (idx !== activeStationIdx) {
      setActiveStationIdx(idx);
    }
  });

  const activeStation = STATIONS[activeStationIdx];
  const isHeaderInteractive = progress < 0.36;
  const isArrived = progress >= 0.85;

  const scrollToStation = (station: StationDef) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const containerTop = window.scrollY + rect.top;
    const maxScrollable = containerRef.current.offsetHeight - window.innerHeight;
    if (maxScrollable <= 0) return;
    window.scrollTo({ top: containerTop + maxScrollable * station.threshold, behavior: 'smooth' });
  };

  return (
    <section
      ref={containerRef}
      className="relative h-[460vh] bg-[#FCFBF8] dark:bg-[#14110F] border-b border-[#E4DDD0] dark:border-[#322923]"
      aria-label="AgentPilot scenic viaduct scroll journey"
    >
      <div className="sticky top-16 h-[calc(100vh-4rem)] min-h-[540px] flex flex-col justify-between overflow-hidden bg-parchment-grain">
        {/* Clean Minimal Header Band */}
        <motion.div
          style={{ opacity: headerOpacity, y: headerY }}
          className={`relative z-20 w-full max-w-7xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6 ${
            isHeaderInteractive ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-wide text-[#7256E8] dark:text-[#C4B5FD] mb-2.5">
              Your AI. Your Rules. Your Control.
            </p>
            <h1
              className="font-display font-semibold tracking-[-0.03em] leading-[1.06] text-[#2B2118] dark:text-[#F3EFE8] mb-4"
              style={{ fontSize: 'clamp(2.15rem, 4.3vw, 3.6rem)', textWrap: 'balance' }}
            >
              The scenic route to governed AI agents.
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenDemoDashboard}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_8px_24px_-8px_rgba(114,86,232,0.55)]"
              >
                <span>Explore Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onJumpToOverview}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6E523B] hover:text-[#2B2118] dark:text-[#B9AA9A] dark:hover:text-[#F3EFE8] px-2 py-2 cursor-pointer whitespace-nowrap"
              >
                <span>Skip to overview</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:text-right">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStation.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              >
                <span
                  className="font-mono text-xs font-semibold tabular-nums"
                  style={{ color: activeStation.color }}
                >
                  {activeStation.num} / 05 · {activeStation.label}
                </span>
                <p className="text-[11px] text-[#8A6A4E] dark:text-[#9E8F7E] mt-1">
                  {progress < 0.34 ? 'Scroll to cross the viaduct' : 'Entering the smoke…'}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Station Navigation Pills kept outside the camera zoom so they never enlarge blurrily */}
        <motion.div
          style={{ opacity: headerOpacity, y: headerY }}
          className={`relative z-20 w-full max-w-7xl mx-auto px-5 sm:px-8 mt-auto pb-2 flex items-center gap-1.5 overflow-x-auto ${
            isHeaderInteractive ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {STATIONS.map((st, idx) => {
            const active = idx === activeStationIdx;
            const passed = idx < activeStationIdx;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => scrollToStation(st)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#1D1815] text-[#2B2118] dark:text-[#F3EFE8] shadow-sm border border-[#E4DDD0] dark:border-[#4A3D34]'
                    : 'text-[#6E523B] dark:text-[#A99A8A] hover:text-[#2B2118] dark:hover:text-[#F3EFE8]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active || passed ? st.color : '#CBBFA9' }}
                />
                <span className="font-mono tabular-nums">{st.num}</span>
                <span className="hidden sm:inline">{st.label}</span>
              </button>
            );
          })}
        </motion.div>

        {/* Full Viaduct + Realistic Engraved Steam Locomotive */}
        <motion.div
          style={{
            scale: cameraScale,
            y: cameraY,
            transformOrigin: useTransform(cameraOriginX, (x) => `${x}% 58%`),
          }}
          className="relative z-10 w-full select-none will-change-transform"
        >
          <svg
            ref={svgRef}
            viewBox="0 0 1440 325"
            preserveAspectRatio="xMidYMax slice"
            className="w-full h-[225px] sm:h-[280px] lg:h-[330px] block overflow-visible"
            role="img"
            aria-label="AgentPilot realistic steam locomotive crossing a stone viaduct with billowing ashy smoke"
          >
            <defs>
              <pattern id="brickV3" width="28" height="14" patternUnits="userSpaceOnUse">
                <rect width="28" height="14" className="fill-[#EFE8DA] dark:fill-[#261E19]" />
                <path
                  d="M0 7H28M14 0V7M0 7V14M28 7V14"
                  className="stroke-[#6B4F37]/50 dark:stroke-[#A88F77]/35"
                  strokeWidth="0.7"
                />
                <path
                  d="M2 3H10M18 10H25"
                  className="stroke-[#6B4F37]/25 dark:stroke-[#A88F77]/20"
                  strokeWidth="0.6"
                />
              </pattern>

              <pattern id="vaultShadeV3" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
                <rect width="6" height="6" className="fill-[#5E412A] dark:fill-[#0F0C0A]" />
                <line x1="0" y1="0" x2="0" y2="6" className="stroke-[#2D1E13]/65 dark:stroke-[#3D2E24]/80" strokeWidth="2.1" />
              </pattern>

              {/* Realistic metallic locomotive gradients */}
              <linearGradient id="boilerMetal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B2D23" />
                <stop offset="16%" stopColor="#6D533E" />
                <stop offset="30%" stopColor="#947459" />
                <stop offset="46%" stopColor="#5C4432" />
                <stop offset="78%" stopColor="#3A2B20" />
                <stop offset="100%" stopColor="#221912" />
              </linearGradient>

              <linearGradient id="smokeboxMetal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2F251E" />
                <stop offset="28%" stopColor="#544234" />
                <stop offset="55%" stopColor="#362A22" />
                <stop offset="100%" stopColor="#1D1611" />
              </linearGradient>

              <linearGradient id="brassTrim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F1D58E" />
                <stop offset="48%" stopColor="#C89B49" />
                <stop offset="100%" stopColor="#7C5A22" />
              </linearGradient>

              <linearGradient id="cabRoofMetal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4A382B" />
                <stop offset="100%" stopColor="#211812" />
              </linearGradient>

              <linearGradient id="woodCarBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#926F52" />
                <stop offset="35%" stopColor="#7C5D43" />
                <stop offset="100%" stopColor="#543D2B" />
              </linearGradient>

              <linearGradient id="woodCarDark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7A5B43" />
                <stop offset="45%" stopColor="#654A35" />
                <stop offset="100%" stopColor="#433022" />
              </linearGradient>

              <linearGradient id="tenderSteel" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5D4635" />
                <stop offset="42%" stopColor="#473427" />
                <stop offset="100%" stopColor="#2A1F17" />
              </linearGradient>

              <linearGradient id="steelRod" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F1EDE5" />
                <stop offset="50%" stopColor="#B8AB9B" />
                <stop offset="100%" stopColor="#6F6254" />
              </linearGradient>

              <linearGradient id="headlampV3" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.82" />
                <stop offset="22%" stopColor="#A5E65A" stopOpacity="0.45" />
                <stop offset="60%" stopColor="#22B8CF" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#22B8CF" stopOpacity="0" />
              </linearGradient>

              <radialGradient id="fireboxGlow" cx="50%" cy="60%" r="60%">
                <stop offset="0%" stopColor="#FF9E3D" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#D97706" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
              </radialGradient>

              <filter id="railShadow" x="-10%" y="-50%" width="120%" height="200%">
                <feGaussianBlur stdDeviation="1.8" />
              </filter>
            </defs>

            <motion.g style={{ opacity: viaductOpacity }}>
              {STATIONS.map((st, idx) => {
                const lit = idx <= activeStationIdx;
                const current = idx === activeStationIdx;
                return (
                  <g key={st.id} transform={`translate(${st.trackX}, 118)`}>
                    <line x1="0" y1="0" x2="0" y2="62" className="stroke-[#4A3728] dark:stroke-[#B9AA9A]" strokeWidth="2.2" />
                    <g
                      style={{
                        transformOrigin: '0px 10px',
                        transform: lit ? 'rotate(-28deg)' : 'rotate(12deg)',
                        transition: 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    >
                      <rect
                        x="0"
                        y="6"
                        width="22"
                        height="7"
                        rx="1.5"
                        fill={lit ? st.color : '#B4A490'}
                        className="stroke-[#2B2118]/70 dark:stroke-[#14110F]"
                        strokeWidth="0.9"
                      />
                    </g>
                    {current && <circle cx="0" cy="10" r="13" fill={st.color} fillOpacity="0.24" />}
                    <circle
                      cx="0"
                      cy="10"
                      r={current ? 5 : 4}
                      fill={lit ? st.color : '#CBBFA9'}
                      className="stroke-[#2B2118] dark:stroke-[#14110F]"
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="-8"
                      textAnchor="middle"
                      fontSize="10"
                      className="font-mono fill-[#5C4330] dark:fill-[#C5B8A8]"
                      fontWeight={current ? 700 : 500}
                    >
                      {st.num}
                    </text>
                  </g>
                );
              })}

              <rect x="0" y="178" width="1440" height="8" className="fill-[#3D2B1E] dark:fill-[#3D3129]" />
              <rect x="0" y="186" width="1440" height="10" fill="url(#brickV3)" className="stroke-[#4A3728] dark:stroke-[#8C7B6B]" strokeWidth="1.2" />
              {Array.from({ length: 72 }).map((_, i) => (
                <line
                  key={i}
                  x1={i * 20 + 10}
                  y1="186"
                  x2={i * 20 + 10}
                  y2="196"
                  className="stroke-[#4A3728]/70 dark:stroke-[#8C7B6B]/60"
                  strokeWidth="1"
                />
              ))}
              <rect x="0" y="196" width="1440" height="9" className="fill-[#D9CEBC] dark:fill-[#2D241E] stroke-[#3D2B1E] dark:stroke-[#8C7B6B]" strokeWidth="1.4" />

              <path
                d={`
                  M 0 205 L 1440 205 L 1440 325 L 1418 325
                  ${ARCH_CENTERS.slice().reverse().map((cx) => `L ${cx + 56} 325 L ${cx + 56} 278 A 56 54 0 0 0 ${cx - 56} 278 L ${cx - 56} 325`).join(' ')}
                  L 0 325 Z
                `}
                fill="url(#brickV3)"
                className="stroke-[#3D2B1E] dark:stroke-[#8C7B6B]"
                strokeWidth="1.5"
              />
              {ARCH_CENTERS.map((cx) => (
                <g key={cx}>
                  <path
                    d={`M ${cx - 56} 325 L ${cx - 56} 278 A 56 54 0 0 1 ${cx + 56} 278 L ${cx + 42} 278 A 42 40 0 0 0 ${cx - 42} 278 L ${cx - 42} 325 Z`}
                    fill="url(#vaultShadeV3)"
                    opacity="0.92"
                  />
                  <path
                    d={`M ${cx - 56} 325 L ${cx - 56} 278 A 56 54 0 0 1 ${cx + 56} 278 L ${cx + 56} 325`}
                    fill="none"
                    className="stroke-[#2B2118] dark:stroke-[#A88F77]"
                    strokeWidth="2"
                  />
                  <rect
                    x={cx - 6}
                    y={218}
                    width="12"
                    height="12"
                    className="fill-[#CFC2AE] dark:fill-[#3D3129] stroke-[#3D2B1E] dark:stroke-[#A88F77]"
                    strokeWidth="1"
                  />
                </g>
              ))}

              {STATIONS.map((st, idx) => (
                <rect
                  key={`beacon-${st.id}`}
                  x={st.trackX - 8}
                  y={198}
                  width="16"
                  height="4.5"
                  rx="1"
                  fill={idx <= activeStationIdx ? st.color : '#B4A490'}
                  style={{ transition: 'fill 300ms ease' }}
                />
              ))}
            </motion.g>

            {/* MOVING REALISTIC AGENTPILOT EXPRESS */}
            <motion.g style={{ x: trainX }}>
              {/* Grounded wheel contact shadow on the stone track bed */}
              <motion.g style={{ opacity: viaductOpacity }}>
                <ellipse cx="242" cy="179.5" rx="228" ry="3.2" fill="#231910" opacity="0.32" filter="url(#railShadow)" />
              </motion.g>

              {/* Volumetric ash smoke is rendered live on AshSmokeCanvas above */}

              {/* REALISTIC ENGRAVED STEAM TRAIN CONSIST */}
              <motion.g style={{ opacity: viaductOpacity }}>
                {/* Realistic headlamp volumetric light beam */}
                <polygon points="444,132 615,104 615,164" fill="url(#headlampV3)" />

                {/* ── WAGON 1: Timber Plank Freight Car ── */}
                <g transform="translate(18, 130)">
                  {/* Rear spring buffer */}
                  <rect x="-4" y="34" width="5" height="3" className="fill-[#2B2118] dark:fill-[#B9AA9A]" />
                  <line x1="-5" y1="32" x2="-5" y2="39" className="stroke-[#2B2118] dark:stroke-[#D5C9BA]" strokeWidth="1.5" />
                  {/* Subtle cargo mound peeking above side */}
                  <path d="M8,10 L18,4 L34,8 L52,3 L70,8 L84,10 Z" className="fill-[#A98B6A] dark:fill-[#5E4A39] stroke-[#2B2118]" strokeWidth="0.9" />
                  {/* Wooden plank body */}
                  <rect x="0" y="10" width="90" height="27" rx="1" fill="url(#woodCarBody)" className="stroke-[#2B2118] dark:stroke-[#D5C9BA]" strokeWidth="1.35" />
                  {/* Horizontal wood plank seams */}
                  <path d="M0 16.5H90M0 23H90M0 29.5H90" className="stroke-[#2B2118]/50" strokeWidth="0.85" />
                  {/* Vertical timber stanchions + corner iron brackets */}
                  {[6, 24, 45, 66, 84].map((sx) => (
                    <rect key={sx} x={sx - 1.4} y="9" width="2.8" height="29" className="fill-[#3F2E21] dark:fill-[#2A1F18] stroke-[#1E1610]" strokeWidth="0.6" />
                  ))}
                  {/* Diagonal timber cross-braces */}
                  <path d="M8,11 L22,36 M43,11 L26,36 M47,11 L64,36 M82,11 L68,36" className="stroke-[#332419]/65" strokeWidth="1.6" />
                  {/* Crisp AgentPilot cargo placard */}
                  <rect x="33" y="17.5" width="24" height="9" rx="1" fill="#1F1813" stroke="#22B8CF" strokeWidth="1.1" />
                  <line x1="36" y1="22" x2="54" y2="22" stroke="#22B8CF" strokeWidth="1.5" />
                  {/* Steel underframe chassis & brake beam */}
                  <rect x="-1" y="37" width="92" height="4.5" className="fill-[#251C15] dark:fill-[#14110F] stroke-[#1A130E]" strokeWidth="0.9" />
                  {/* Leaf springs & axleboxes */}
                  {[18, 72].map((wx) => (
                    <g key={`ax1-${wx}`}>
                      <path d={`M ${wx - 9} 40 Q ${wx} 44 ${wx + 9} 40`} fill="none" className="stroke-[#3B2E24]" strokeWidth="1.8" />
                      <g transform={`translate(${wx}, 43)`}>
                        <motion.g style={{ rotate: wheelRotation, transformOrigin: '0px 0px' }}>
                          <circle r="7.2" className="fill-[#1D1610] stroke-[#6E5643] dark:stroke-[#C8BAAC]" strokeWidth="1.8" />
                          <circle r="4.9" fill="none" className="stroke-[#8E7660]" strokeWidth="0.7" />
                          {[0, 45, 90, 135].map((a) => (
                            <line key={a} x1="-4.8" y1="0" x2="4.8" y2="0" transform={`rotate(${a})`} className="stroke-[#B9AA9A]" strokeWidth="0.9" />
                          ))}
                          <circle r="1.7" fill="#D5C9BA" />
                        </motion.g>
                      </g>
                      <rect x={wx - 2.5} y="41" width="5" height="3.5" rx="0.6" className="fill-[#3D2E23] stroke-[#1A130E]" strokeWidth="0.6" />
                    </g>
                  ))}
                  {/* Buffer & chain coupling */}
                  <rect x="90" y="36" width="12" height="2.4" className="fill-[#251C15]" />
                  <path d="M90,37.5 Q96,42 102,37.5" fill="none" className="stroke-[#251C15] dark:stroke-[#C5B8A8]" strokeWidth="1.3" />
                </g>

                {/* ── WAGON 2: Heavy Freight Car ── */}
                <g transform="translate(120, 130)">
                  <rect x="0" y="10" width="84" height="27" rx="1" fill="url(#woodCarDark)" className="stroke-[#2B2118] dark:stroke-[#D5C9BA]" strokeWidth="1.35" />
                  <path d="M0 16.5H84M0 23H84M0 29.5H84" className="stroke-[#2B2118]/50" strokeWidth="0.85" />
                  {[6, 26, 42, 58, 78].map((sx) => (
                    <rect key={sx} x={sx - 1.4} y="9" width="2.8" height="29" className="fill-[#36261B] stroke-[#1E1610]" strokeWidth="0.6" />
                  ))}
                  <path d="M8,11 L24,36 M76,11 L60,36" className="stroke-[#2D2016]/60" strokeWidth="1.6" />
                  {/* AgentPilot placard */}
                  <rect x="30" y="17.5" width="24" height="9" rx="1" fill="#1F1813" stroke="#7256E8" strokeWidth="1.1" />
                  <line x1="33" y1="22" x2="51" y2="22" stroke="#C4B5FD" strokeWidth="1.5" />
                  <rect x="-1" y="37" width="86" height="4.5" className="fill-[#251C15] dark:fill-[#14110F]" />
                  {[18, 66].map((wx) => (
                    <g key={`ax2-${wx}`}>
                      <path d={`M ${wx - 9} 40 Q ${wx} 44 ${wx + 9} 40`} fill="none" className="stroke-[#3B2E24]" strokeWidth="1.8" />
                      <g transform={`translate(${wx}, 43)`}>
                        <motion.g style={{ rotate: wheelRotation, transformOrigin: '0px 0px' }}>
                          <circle r="7.2" className="fill-[#1D1610] stroke-[#6E5643] dark:stroke-[#C8BAAC]" strokeWidth="1.8" />
                          <circle r="4.9" fill="none" className="stroke-[#8E7660]" strokeWidth="0.7" />
                          {[0, 45, 90, 135].map((a) => (
                            <line key={a} x1="-4.8" y1="0" x2="4.8" y2="0" transform={`rotate(${a})`} className="stroke-[#B9AA9A]" strokeWidth="0.9" />
                          ))}
                          <circle r="1.7" fill="#D5C9BA" />
                        </motion.g>
                      </g>
                      <rect x={wx - 2.5} y="41" width="5" height="3.5" rx="0.6" className="fill-[#3D2E23] stroke-[#1A130E]" strokeWidth="0.6" />
                    </g>
                  ))}
                  <rect x="84" y="36" width="12" height="2.4" className="fill-[#251C15]" />
                  <path d="M84,37.5 Q90,42 96,37.5" fill="none" className="stroke-[#251C15] dark:stroke-[#C5B8A8]" strokeWidth="1.3" />
                </g>

                {/* ── COAL TENDER (Faceted Coal Mound + Riveted Steel Water Tank) ── */}
                <g transform="translate(216, 124)">
                  {/* Realistic heaped coal mound */}
                  <path
                    d="M4,12 L12,4 L24,6 L34,0 L48,3 L60,1 L72,6 L84,12 Z"
                    className="fill-[#1E1915] stroke-[#0F0C0A]"
                    strokeWidth="0.9"
                  />
                  {/* Subtle shiny coal facet glints */}
                  <path d="M18,7 L24,5 L22,9 Z M34,2 L41,4 L36,7 Z M52,4 L59,3 L56,8 Z M66,8 L72,7 L70,10 Z" fill="#4A4138" opacity="0.85" />
                  {/* Flared top coping lip */}
                  <path d="M-2,11 L92,11 L90,14 L0,14 Z" className="fill-[#2D221A] stroke-[#17110C]" strokeWidth="0.8" />
                  {/* Riveted tender water tank body */}
                  <rect x="0" y="14" width="90" height="28" rx="1" fill="url(#tenderSteel)" className="stroke-[#1E1610] dark:stroke-[#D5C9BA]" strokeWidth="1.35" />
                  {/* Subtle side panel recess + brass trim stripe */}
                  <rect x="5" y="18" width="80" height="20" fill="none" stroke="#8C6E52" strokeWidth="0.7" opacity="0.65" />
                  <line x1="2" y1="29" x2="88" y2="29" stroke="url(#brassTrim)" strokeWidth="1.6" opacity="0.85" />
                  {/* Lime signal badge */}
                  <rect x="33" y="21" width="24" height="5" rx="0.8" fill="#1C1611" stroke="#A5E65A" strokeWidth="0.9" />
                  <line x1="36" y1="23.5" x2="54" y2="23.5" stroke="#A5E65A" strokeWidth="1.2" />
                  {/* Vertical rivet seams */}
                  {[16, 45, 74].map((rx) => (
                    <line key={rx} x1={rx} y1="14" x2={rx} y2="42" stroke="#221912" strokeWidth="0.9" strokeDasharray="1.5 2.5" />
                  ))}
                  {/* Brake handwheel + rear ladder */}
                  <line x1="4" y1="14" x2="4" y2="42" className="stroke-[#221912]" strokeWidth="1.3" />
                  <rect x="0" y="42" width="91" height="5.5" className="fill-[#1E1610] dark:fill-[#14110F]" />
                  {/* Three spoked tender wheelsets with springs */}
                  {[17, 45, 73].map((wx) => (
                    <g key={`tw-${wx}`}>
                      <path d={`M ${wx - 8.5} 45.5 Q ${wx} 49 ${wx + 8.5} 45.5`} fill="none" className="stroke-[#3E3025]" strokeWidth="1.8" />
                      <g transform={`translate(${wx}, 49)`}>
                        <motion.g style={{ rotate: wheelRotation, transformOrigin: '0px 0px' }}>
                          <circle r="7.2" className="fill-[#1D1610] stroke-[#705744] dark:stroke-[#C8BAAC]" strokeWidth="1.9" />
                          <circle r="4.9" fill="none" className="stroke-[#967E68]" strokeWidth="0.7" />
                          {[0, 45, 90, 135].map((a) => (
                            <line key={a} x1="-4.8" y1="0" x2="4.8" y2="0" transform={`rotate(${a})`} className="stroke-[#B9AA9A]" strokeWidth="0.9" />
                          ))}
                          <circle r="1.7" fill="#D5C9BA" />
                        </motion.g>
                      </g>
                      <rect x={wx - 2.6} y="46.5" width="5.2" height="3.5" rx="0.6" className="fill-[#3D2E23] stroke-[#1A130E]" strokeWidth="0.6" />
                    </g>
                  ))}
                  {/* Heavy drawbar coupling to locomotive */}
                  <rect x="90" y="42.5" width="12" height="3" className="fill-[#1E1610]" />
                </g>

                {/* ── CLASSIC 4-4-0 / 2-4-0 STEAM LOCOMOTIVE ── */}
                <g transform="translate(316, 98)">
                  {/* Warm firebox glow peeking beneath cab */}
                  <ellipse cx="32" cy="68" rx="18" ry="6" fill="url(#fireboxGlow)" />

                  {/* Engineer cab */}
                  <rect x="3" y="18" width="46" height="44" fill="url(#tenderSteel)" className="stroke-[#1E1610] dark:stroke-[#D5C9BA]" strokeWidth="1.4" />
                  {/* Subtle panel border & brass number plate */}
                  <rect x="8" y="41" width="36" height="16" fill="none" stroke="url(#brassTrim)" strokeWidth="0.9" opacity="0.8" />
                  <rect x="19" y="45" width="14" height="7" rx="1" fill="#1F1813" stroke="#C89B49" strokeWidth="0.8" />
                  <text x="26" y="50.5" textAnchor="middle" fontSize="5" fill="#F1D58E" className="font-mono font-bold">01</text>

                  {/* Overhanging curved cab roof */}
                  <path d="M-3,18 Q26,11 54,18 L52,21 L0,21 Z" fill="url(#cabRoofMetal)" className="stroke-[#1A130E]" strokeWidth="1.1" />
                  {/* Arched cab side window with mullions & warm interior glow */}
                  <rect x="12" y="24" width="22" height="15" rx="2.5" fill="#FCEFD4" className="stroke-[#1E1610]" strokeWidth="1.2" />
                  <rect x="12" y="24" width="22" height="15" rx="2.5" fill="url(#fireboxGlow)" opacity="0.35" />
                  <line x1="23" y1="24" x2="23" y2="39" stroke="#2D221A" strokeWidth="1" />
                  {/* Cab vertical grab handrail */}
                  <line x1="5" y1="24" x2="5" y2="60" stroke="url(#brassTrim)" strokeWidth="1.2" />

                  {/* Cylindrical riveted main boiler */}
                  <rect x="49" y="26" width="54" height="30" rx="2" fill="url(#boilerMetal)" className="stroke-[#1E1610] dark:stroke-[#D5C9BA]" strokeWidth="1.35" />
                  {/* Dark iron smokebox at front of boiler */}
                  <rect x="98" y="25" width="22" height="32" rx="1.5" fill="url(#smokeboxMetal)" className="stroke-[#18120D] dark:stroke-[#D5C9BA]" strokeWidth="1.35" />
                  {/* Rounded smokebox door front face */}
                  <ellipse cx="120" cy="41" rx="3.2" ry="13.5" fill="#2A2018" className="stroke-[#18120D]" strokeWidth="1" />
                  <line x1="120" y1="36" x2="120" y2="46" stroke="#9C846E" strokeWidth="0.9" />

                  {/* Brass boiler clamping bands */}
                  {[58, 72, 86, 98].map((bx) => (
                    <rect key={bx} x={bx} y="25.5" width="2.2" height="31" fill="url(#brassTrim)" opacity="0.92" />
                  ))}
                  {/* Boiler side horizontal brass handrail & stanchions */}
                  <line x1="49" y1="34" x2="112" y2="34" stroke="url(#brassTrim)" strokeWidth="1.15" />
                  {[62, 82, 102].map((hx) => (
                    <circle key={hx} cx={hx} cy="34" r="1.2" fill="#F1D58E" />
                  ))}

                  {/* Safety whistle & sand dome */}
                  <rect x="57" y="19" width="2.2" height="8" fill="url(#brassTrim)" />
                  <path d="M63,26 C63,16 74,16 74,26 Z" fill="url(#boilerMetal)" className="stroke-[#1E1610]" strokeWidth="1.1" />
                  {/* Tall brass-capped steam dome */}
                  <path d="M79,26 C79,13 93,13 93,26 Z" fill="url(#boilerMetal)" className="stroke-[#1E1610]" strokeWidth="1.2" />
                  <path d="M81,17 Q86,14 91,17" fill="none" stroke="url(#brassTrim)" strokeWidth="1.8" />
                  {/* Brass bell bracket between dome & chimney */}
                  <path d="M96,26 L96,20 L99,20 L99,26" fill="none" stroke="#1E1610" strokeWidth="0.9" />
                  <path d="M95.5,24 L99.5,24 L98.5,21 L96.5,21 Z" fill="url(#brassTrim)" />

                  {/* Realistic flared cast-iron smokestack (chimney) */}
                  <path d="M104,25 L105.5,8 L113.5,8 L115,25 Z" fill="url(#smokeboxMetal)" className="stroke-[#140F0C]" strokeWidth="1.15" />
                  <path d="M101,6 L118,6 L115.5,10 L103.5,10 Z" fill="#2A2018" className="stroke-[#140F0C]" strokeWidth="1.1" />
                  <rect x="103" y="4.5" width="13" height="2" rx="0.6" fill="#46372C" />

                  {/* Classic front brass headlamp bracket & glowing lens */}
                  <rect x="115" y="29" width="8" height="9" rx="1.2" fill="#2D221A" className="stroke-[#140F0C]" strokeWidth="1" />
                  <ellipse cx="123" cy="33.5" rx="2" ry="3.8" fill="#FFF7D6" stroke="#A5E65A" strokeWidth="1" />

                  {/* Running board & steel main chassis */}
                  <rect x="0" y="56" width="124" height="3.2" fill="#2A1F18" className="stroke-[#18120D]" strokeWidth="0.7" />
                  <rect x="0" y="59" width="126" height="8" fill="#1F1813" className="stroke-[#140F0C]" strokeWidth="0.9" />
                  {/* Front buffer beam */}
                  <rect x="122" y="58" width="5" height="12" fill="#7C2D12" className="stroke-[#140F0C]" strokeWidth="0.8" />

                  {/* Slatted iron cowcatcher (pilot) */}
                  <path d="M124,62 L144,79 L121,79 Z" fill="#241B14" className="stroke-[#140F0C]" strokeWidth="1" />
                  <path d="M125,65 L125,79 M129,67 L132,79 M133,70 L138,79 M123,71 L136,71 M122,75 L141,75" stroke="#6B533E" strokeWidth="0.95" />

                  {/* External steam cylinder housing */}
                  <rect x="92" y="61" width="19" height="11.5" rx="1.8" fill="url(#smokeboxMetal)" className="stroke-[#140F0C]" strokeWidth="1.2" />
                  <line x1="92" y1="64" x2="111" y2="64" stroke="url(#brassTrim)" strokeWidth="1" />
                  <line x1="92" y1="69.5" x2="111" y2="69.5" stroke="url(#brassTrim)" strokeWidth="1" />
                  {/* Crosshead slide bars extending toward driving wheels */}
                  <line x1="72" y1="64.5" x2="92" y2="64.5" stroke="url(#steelRod)" strokeWidth="1.6" />
                  <line x1="72" y1="69" x2="92" y2="69" stroke="url(#steelRod)" strokeWidth="1.6" />

                  {/* Large multi-spoked driving wheels with counterweights */}
                  {[26, 56].map((wx) => (
                    <g key={`dw-${wx}`} transform={`translate(${wx}, 70.5)`}>
                      <motion.g style={{ rotate: wheelRotation, transformOrigin: '0px 0px' }}>
                        <circle r="11.5" fill="#1C150F" className="stroke-[#785E48] dark:stroke-[#CFC1B2]" strokeWidth="2.3" />
                        <circle r="9.2" fill="none" stroke="#9C846E" strokeWidth="0.8" />
                        {/* Counterweight crescent */}
                        <path d="M -5.5,-7.5 A 9,9 0 0 1 5.5,-7.5 L 3.8,-5 A 6.2,6.2 0 0 0 -3.8,-5 Z" fill="#46362A" />
                        {/* 8 fine spokes */}
                        {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((a) => (
                          <line key={a} x1="-8.8" y1="0" x2="8.8" y2="0" transform={`rotate(${a})`} stroke="#C5B8A8" strokeWidth="1.05" />
                        ))}
                        {/* Crankpin & hub */}
                        <circle r="3" fill="#2A1F18" stroke="#F1D58E" strokeWidth="0.9" />
                        <circle cx="6.2" cy="0" r="1.8" fill="#7256E8" stroke="#F1EDE5" strokeWidth="0.6" />
                      </motion.g>
                    </g>
                  ))}

                  {/* Front lead bogie truck & smaller spoked wheels */}
                  <rect x="85" y="72.5" width="32" height="2.4" fill="#2D221A" />
                  {[90, 112].map((wx) => (
                    <g key={`lw-${wx}`} transform={`translate(${wx}, 74.5)`}>
                      <motion.g style={{ rotate: wheelRotation, transformOrigin: '0px 0px' }}>
                        <circle r="7.2" fill="#1C150F" className="stroke-[#6E5643] dark:stroke-[#CFC1B2]" strokeWidth="1.9" />
                        <circle r="5" fill="none" stroke="#9C846E" strokeWidth="0.65" />
                        {[0, 45, 90, 135].map((a) => (
                          <line key={a} x1="-4.8" y1="0" x2="4.8" y2="0" transform={`rotate(${a})`} stroke="#C5B8A8" strokeWidth="0.9" />
                        ))}
                        <circle r="1.6" fill="#D5C9BA" />
                      </motion.g>
                    </g>
                  ))}

                  {/* REAL ANIMATED RECIPROCATING COUPLING ROD + MAIN CONNECTING ROD */}
                  <motion.g style={{ x: rodOffsetX, y: rodOffsetY }}>
                    {/* Coupling rod linking both driving wheel crankpins */}
                    <rect x="24" y="68.9" width="34" height="3.2" rx="1.4" fill="url(#steelRod)" stroke="#231A13" strokeWidth="0.65" />
                    <circle cx="26" cy="70.5" r="1.6" fill="#A5E65A" stroke="#231A13" strokeWidth="0.5" />
                    <circle cx="56" cy="70.5" r="1.6" fill="#A5E65A" stroke="#231A13" strokeWidth="0.5" />
                    {/* Piston connecting rod reaching forward toward steam cylinder */}
                    <line x1="56" y1="70.5" x2="91" y2="66.8" stroke="url(#steelRod)" strokeWidth="2.8" strokeLinecap="round" />
                    <line x1="56" y1="70.5" x2="91" y2="66.8" stroke="#231A13" strokeWidth="0.55" strokeLinecap="round" />
                  </motion.g>
                </g>
              </motion.g>
            </motion.g>
          </svg>
        </motion.div>

        {/* REAL-TIME VOLUMETRIC ASH SMOKE PLUME & FULL-BLEED TRANSITION SWEEP */}
        <AshSmokeCanvas progress={smooth} trainX={trainX} svgRef={svgRef} />

        {/* Vintage Hanging Wooden Railway Platform Signboards Inside the Ash Smoke */}
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-4 sm:px-6 overflow-hidden">
          <motion.div
            style={{ opacity: beat1Opacity, y: beat1Y }}
            className="absolute flex items-center justify-center -mt-10 sm:-mt-14"
          >
            <PlatformSignboard
              index={0}
              platformNum="01"
              label="Observe"
              headline="Every step, traced."
              hint="Scroll for Platform 02"
              accent="#0EA5B7"
            />
          </motion.div>

          <motion.div
            style={{ opacity: beat2Opacity, y: beat2Y }}
            className="absolute flex items-center justify-center -mt-10 sm:-mt-14"
          >
            <PlatformSignboard
              index={1}
              platformNum="02"
              label="Govern"
              headline="Rules before writes run."
              hint="Scroll for Platform 03"
              accent="#7256E8"
            />
          </motion.div>

          <motion.div
            style={{ opacity: beat3Opacity, y: beat3Y }}
            className="absolute flex items-center justify-center -mt-10 sm:-mt-14"
          >
            <PlatformSignboard
              index={2}
              platformNum="03"
              label="Approve"
              headline="Humans stay in control."
              hint="Arriving at AgentPilot"
              accent="#E11D48"
            />
          </motion.div>
        </div>

        {/* Grand Signal Station Arrival (After Ash Smoke Parts) */}
        <motion.div
          style={{ opacity: arrivalOpacity, scale: arrivalScale }}
          className={`absolute inset-0 z-30 flex items-center justify-center px-5 sm:px-8 overflow-hidden ${
            isArrived ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Subtle Engraved Station Canopy Arches & Horizon Rail */}
          <svg
            viewBox="0 0 1440 760"
            preserveAspectRatio="xMidYMax slice"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-75 dark:opacity-55"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="stationSkylight" cx="50%" cy="32%" r="58%">
                <stop offset="0%" stopColor="#7256E8" stopOpacity="0.11" />
                <stop offset="45%" stopColor="#22B8CF" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#FCFBF8" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="stationHorizon" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#CBBFA9" stopOpacity="0" />
                <stop offset="20%" stopColor="#8A6A4E" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#7256E8" stopOpacity="0.55" />
                <stop offset="80%" stopColor="#8A6A4E" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#CBBFA9" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Soft warm-violet skylight glow behind central headline */}
            <rect width="1440" height="760" fill="url(#stationSkylight)" />

            {/* Concentric vaulted railway terminal arches */}
            <path
              d="M 180 760 L 180 420 A 540 500 0 0 1 1260 420 L 1260 760"
              fill="none"
              className="stroke-[#CBBFA9]/55 dark:stroke-[#4A3D34]/65"
              strokeWidth="1.25"
            />
            <path
              d="M 270 760 L 270 430 A 450 420 0 0 1 1170 430 L 1170 760"
              fill="none"
              className="stroke-[#CBBFA9]/45 dark:stroke-[#4A3D34]/55"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            <path
              d="M 380 760 L 380 445 A 340 320 0 0 1 1060 445 L 1060 760"
              fill="none"
              className="stroke-[#CBBFA9]/35 dark:stroke-[#4A3D34]/45"
              strokeWidth="0.9"
            />

            {/* Subtle radial canopy ribs */}
            {[-52, -32, -14, 14, 32, 52].map((deg) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={720 + Math.cos(rad) * 300}
                  y1={460 + Math.sin(rad) * 300}
                  x2={720 + Math.cos(rad) * 560}
                  y2={460 + Math.sin(rad) * 560}
                  className="stroke-[#CBBFA9]/25 dark:stroke-[#4A3D34]/35"
                  strokeWidth="0.85"
                />
              );
            })}

            {/* Delicate arrival platform rail line */}
            <line x1="0" y1="686" x2="1440" y2="686" stroke="url(#stationHorizon)" strokeWidth="1.5" />
            <line x1="0" y1="696" x2="1440" y2="696" className="stroke-[#8A6A4E]/20 dark:stroke-[#6E5B4D]/25" strokeWidth="1" />
          </svg>

          {/* Main Arrival Content */}
          <div className="relative z-10 max-w-3xl w-full text-center flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 dark:bg-[#1D1815]/85 border border-[#E4DDD0] dark:border-[#3A3028] shadow-sm mb-4">
              <span className="w-2 h-2 rounded-full bg-[#65A30D] dark:bg-[#A5E65A] animate-pulse" />
              <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#4E3B2B] dark:text-[#D5C9BA]">
                Arrived · AgentPilot
              </span>
            </div>

            <h2
              className="font-display font-semibold tracking-[-0.03em] leading-[1.06] text-[#2B2118] dark:text-[#F3EFE8] mb-5"
              style={{ fontSize: 'clamp(2.1rem, 4.3vw, 3.55rem)', textWrap: 'balance' }}
            >
              Observe. Understand. Govern. Approve. Improve.
            </h2>

            {/* Illuminated 5-Station Completed Signal Rail */}
            <div className="relative w-full max-w-xl mb-7 px-2">
              <div className="absolute left-6 right-6 top-2 h-[2px] bg-gradient-to-r from-[#0EA5B7] via-[#7256E8] via-[#D97706] via-[#E11D48] to-[#65A30D] rounded-full opacity-75" />
              <div className="relative flex items-start justify-between">
                {STATIONS.map((st) => (
                  <div key={`arr-${st.id}`} className="flex flex-col items-center gap-1.5 w-16">
                    <span
                      className="w-4 h-4 rounded-full ring-4 ring-[#FCFBF8] dark:ring-[#14110F] shadow-sm"
                      style={{ backgroundColor: st.color }}
                    />
                    <span className="text-[11px] font-medium text-[#5C4330] dark:text-[#C5B8A8] whitespace-nowrap">
                      {st.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Compact Live Control Dispatch Snapshot Card */}
            <div className="w-full max-w-2xl rounded-xl bg-white/90 dark:bg-[#1D1815]/90 backdrop-blur-sm border border-[#E4DDD0] dark:border-[#3A3028] shadow-[0_18px_46px_-22px_rgba(43,33,24,0.18)] px-5 py-4 mb-6">
              <div className="grid grid-cols-3 divide-x divide-[#EFE9DD] dark:divide-[#322923] text-center">
                {[
                  { label: 'Active Agents', value: '5 / 8', color: '#0EA5B7' },
                  { label: 'Policy-Cleared', value: '96.4%', color: '#65A30D' },
                  { label: 'Pending Review', value: '3', color: '#D97706' },
                ].map((metric) => (
                  <div key={metric.label} className="px-2 sm:px-4">
                    <p className="font-display font-semibold text-xl sm:text-2xl tabular-nums text-[#2B2118] dark:text-[#F3EFE8]">
                      {metric.value}
                    </p>
                    <p className="text-[11px] font-medium mt-0.5 flex items-center justify-center gap-1.5 text-[#6E523B] dark:text-[#B9AA9A]">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: metric.color }} />
                      <span className="truncate">{metric.label}</span>
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8A6A4E] dark:text-[#9E8F7E] mt-2.5 pt-2.5 border-t border-[#F1ECE2] dark:border-[#2A221D]">
                Phase 1 · Simulated Demo Data
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenDemoDashboard}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_10px_28px_-10px_rgba(114,86,232,0.55)]"
              >
                <span>Open Live Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white dark:bg-[#1D1815] border border-[#CFC2AE] dark:border-[#4A3D34] hover:border-[#7256E8] text-[#2B2118] dark:text-[#F3EFE8] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Get Started</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onJumpToOverview}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E523B] dark:text-[#B9AA9A] hover:text-[#2B2118] dark:hover:text-[#F3EFE8] mt-4 cursor-pointer"
            >
              <span>Continue to Overview</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
