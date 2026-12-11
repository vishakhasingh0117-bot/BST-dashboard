import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Sparkles, TrendingUp } from 'lucide-react';
import { AnalyticsSummary, PageId } from '../types/hr';
import { formatPercent } from '../utils/formatters';
import { WhimsicalLogo } from './WhimsicalLogo';

interface AttritionPulseStageProps {
  analytics: AnalyticsSummary;
  onNavigate: (page: PageId) => void;
  onOpenSummaryGenerator: () => void;
}

export const AttritionPulseStage: React.FC<AttritionPulseStageProps> = ({
  analytics,
  onNavigate,
  onOpenSummaryGenerator,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { kpis, byDepartment, monthlyExits } = analytics;

  const topDepts = useMemo(
    () =>
      [...byDepartment]
        .filter((d) => d.total > 0)
        .sort((a, b) => b.attritionRate - a.attritionRate)
        .slice(0, 3),
    [byDepartment]
  );

  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [animatedRate, setAnimatedRate] = useState(
    prefersReducedMotion ? kpis.overallAttritionRate : 0
  );

  // Smooth count-up for the hero gauge number when data updates
  useEffect(() => {
    if (prefersReducedMotion) {
      setAnimatedRate(kpis.overallAttritionRate);
      return;
    }

    let rafId = 0;
    const startVal = 0;
    const targetVal = kpis.overallAttritionRate;
    const duration = 750;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedRate(startVal + (targetVal - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [kpis.overallAttritionRate, prefersReducedMotion]);

  // Auto-rotate the spotlight department every 4.5s unless reduced motion
  useEffect(() => {
    if (prefersReducedMotion || topDepts.length <= 1) return;
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % topDepts.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [topDepts.length, prefersReducedMotion]);

  useEffect(() => {
    if (spotlightIndex >= topDepts.length) {
      setSpotlightIndex(0);
    }
  }, [spotlightIndex, topDepts.length]);

  const activeDept = topDepts[spotlightIndex] ?? topDepts[0];

  // Build SVG sparkline path from real monthlyExits data
  const sparklinePath = useMemo(() => {
    if (monthlyExits.length < 2) return '';
    const w = 220;
    const h = 38;
    const maxVal = Math.max(...monthlyExits.map((m) => m.total), 1);
    const minVal = Math.min(...monthlyExits.map((m) => m.total), 0);
    const range = Math.max(maxVal - minVal, 1);

    return monthlyExits
      .map((m, idx) => {
        const x = (idx / (monthlyExits.length - 1)) * w;
        const y = h - ((m.total - minVal) / range) * (h - 8) - 4;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [monthlyExits]);

  // Ring geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clampedRate = Math.min(Math.max(kpis.overallAttritionRate, 0), 100);
  const strokeDashoffset = circumference * (1 - clampedRate / 100);

  const badgeColors = [
    'bg-[#FFE4E6] text-[#9F1239]',
    'bg-[#FEF3C7] text-[#92400E]',
    'bg-[#DDD6FE] text-[#4C1D95]',
  ];

  return (
    <div className="relative flex flex-col items-center justify-between gap-3 rounded-2xl border-2 border-[#1E1B4B] bg-[#FFFDF7] p-4 text-[#1E1B4B] shadow-[4px_4px_0px_#1E1B4B] sm:flex-row">
      {/* Left Interactive 3D Orbit & Gauge */}
      <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
        {/* Outer rotating orbit ring */}
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-dashed border-violet-300"
        >
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[#1E1B4B] bg-[#FDE047]" />
          <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-[#1E1B4B] bg-[#34D399]" />
        </motion.div>

        {/* Inner counter-rotating orbit dot */}
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { rotate: -360 }}
          transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute inset-3 rounded-full border border-indigo-200/80"
        >
          <span className="absolute left-0 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#1E1B4B] bg-[#FB7185]" />
        </motion.div>

        {/* Animated Attrition Progress Gauge SVG */}
        <svg viewBox="0 0 128 128" className="relative h-28 w-28 -rotate-90 drop-shadow-xs">
          <defs>
            <linearGradient id="pulseGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EC4899" />
              <stop offset="55%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="#FFFFFF"
            stroke="#E2E8F0"
            strokeWidth="10"
          />
          <motion.circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="url(#pulseGaugeGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={
              prefersReducedMotion
                ? { strokeDashoffset }
                : { strokeDashoffset: circumference }
            }
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>

        {/* Center Interactive Stat */}
        <button
          type="button"
          onClick={onOpenSummaryGenerator}
          title="Open Executive Summary Generator"
          className="group absolute inset-6 flex flex-col items-center justify-center rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
        >
          <span className="font-mono-tabular text-lg font-extrabold leading-none text-[#1E1B4B]">
            {animatedRate.toFixed(1)}%
          </span>
          <span className="mt-1 text-[10px] font-extrabold tracking-tight text-violet-700 group-hover:underline">
            Exit Rate
          </span>
        </button>

        {/* Floating Mascot Sticker Badge */}
        <div className="pointer-events-none absolute -right-2 -top-2 scale-75">
          <WhimsicalLogo size="sm" animated={!prefersReducedMotion} />
        </div>
      </div>

      {/* Right Spotlight Cycle + Live Monthly Trajectory Sparkline */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 self-stretch">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-violet-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Live Hotspot Spotlight</span>
          </span>
          <div className="flex items-center gap-1">
            {topDepts.map((dept, idx) => (
              <button
                key={dept.label}
                type="button"
                onClick={() => setSpotlightIndex(idx)}
                className={`rounded-md border border-[#1E1B4B] px-1.5 py-0.5 text-[10px] font-extrabold transition-transform ${
                  idx === spotlightIndex
                    ? 'bg-[#FDE047] text-[#1E1B4B] -translate-y-0.5 shadow-[2px_2px_0px_#1E1B4B]'
                    : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
                aria-label={`Spotlight ${dept.label}`}
              >
                #{idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Animated Switching Spotlight Card */}
        <div className="min-h-[60px]">
          <AnimatePresence mode="wait">
            {activeDept ? (
              <motion.button
                key={activeDept.label}
                type="button"
                onClick={() => onNavigate('attrition-analysis')}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.24 }}
                className={`w-full rounded-xl border-2 border-[#1E1B4B] p-2.5 text-left shadow-[2px_2px_0px_#1E1B4B] transition-transform hover:-translate-y-0.5 ${
                  badgeColors[spotlightIndex % badgeColors.length]
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-sm font-extrabold">
                    {activeDept.label}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-mono-tabular text-xs font-extrabold shrink-0">
                    {formatPercent(activeDept.attritionRate)}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-0.5 font-mono-tabular text-[11px] font-semibold opacity-85">
                  {activeDept.exits} exits of {activeDept.total} staff · {activeDept.voluntaryExits} voluntary
                </div>
              </motion.button>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Animated Monthly Sparkline */}
        {sparklinePath && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5">
            <div className="flex items-center gap-1.5 shrink-0">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-700" />
              <span className="text-[10px] font-bold text-indigo-900">
                {monthlyExits.length}m Pace
              </span>
            </div>
            <svg viewBox="0 0 220 38" className="h-7 w-full max-w-[165px] overflow-visible">
              <motion.path
                d={sparklinePath}
                fill="none"
                stroke="#4F46E5"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
              />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
};
