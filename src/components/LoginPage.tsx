import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, ArrowRight, Coffee, Compass, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { Tilt3DCard } from './Tilt3DCard';
import { WhimsicalLogo } from './WhimsicalLogo';

interface LoginPageProps {
  onGoogleLogin: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onGoogleLogin, loading, error }) => {
  const [hoveringBtn, setHoveringBtn] = useState(false);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#FFFDF7] via-[#EEF2FF] to-[#FCE7F3] text-[#1E1B4B]">
      {/* Graph-paper dot pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(rgba(99, 102, 241, 0.22) 1.5px, transparent 1.5px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Colorful Floating Whimsical Blobs */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 26, -16, 0], y: [0, -22, 18, 0], rotate: [0, 8, -5, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -left-20 -top-20 h-80 w-80 rounded-full bg-gradient-to-tr from-amber-300/45 via-rose-300/35 to-violet-300/35 blur-2xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -30, 18, 0], y: [0, 24, -18, 0] }}
        transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-24 -right-20 h-96 w-96 rounded-full bg-gradient-to-tr from-teal-300/40 via-sky-300/35 to-fuchsia-300/35 blur-2xl"
      />

      {/* Floating Quirky Stickers */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -14, 0], rotate: [-8, 6, -8] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-[8%] top-[12%] hidden rounded-2xl border-2 border-[#1E1B4B] bg-[#FDE047] px-3 py-1.5 text-xs font-bold shadow-[3px_3px_0px_#1E1B4B] lg:flex items-center gap-1.5"
      >
        <Star className="h-3.5 w-3.5 fill-[#1E1B4B]" />
        <span>Campus Study Desk</span>
      </motion.div>

      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 12, 0], rotate: [5, -6, 5] }}
        transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute bottom-[11%] left-[12%] hidden rounded-2xl border-2 border-[#1E1B4B] bg-[#6EE7B7] px-3 py-1.5 text-xs font-bold shadow-[3px_3px_0px_#1E1B4B] lg:flex items-center gap-1.5"
      >
        <Coffee className="h-3.5 w-3.5" />
        <span>1,200 Real Records</span>
      </motion.div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-10 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Side: Quirky 3D Mascot & Interactive Flashcards */}
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="flex items-center gap-4"
            >
              <WhimsicalLogo size="lg" />
              <div>
                <div className="font-display text-3xl font-extrabold tracking-tight text-[#1E1B4B]">
                  AttritionLens
                </div>
                <div className="mt-0.5 inline-block rounded-lg border border-[#1E1B4B] bg-[#E0E7FF] px-2.5 py-0.5 text-xs font-bold text-[#4338CA]">
                  Quirky HR Story Lab · 3D Edition
                </div>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#1E1B4B] sm:text-5xl [text-wrap:balance]"
            >
              Make Attrition Data{' '}
              <span className="relative inline-block rounded-xl border-2 border-[#1E1B4B] bg-[#FDE047] px-2.5 py-0.5 text-[#1E1B4B] shadow-[3px_3px_0px_#1E1B4B] -rotate-1">
                Pop in 3D!
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14 }}
              className="max-w-xl text-sm leading-relaxed text-slate-700 sm:text-base"
            >
              Grab your study notebook and explore 1,200 employee stories through 3D charts, playful
              flashcards, and snappy app tabs from Context → Insight → Action.
            </motion.p>

            {/* 3D Whimsical Flashcard Trio */}
            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
              <Tilt3DCard
                intensity={12}
                delay={0.18}
                className="rounded-2xl bg-gradient-to-br from-[#DDD6FE] to-[#C4B5FD] p-4"
              >
                <div className="depth-layer-1">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#1E1B4B] bg-white text-violet-700">
                    <Compass className="h-4 w-4" />
                  </div>
                  <div className="mt-3 font-mono-tabular text-2xl font-extrabold text-[#1E1B4B]">
                    7 Tabs
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-violet-950">
                    Snappy app chapters
                  </div>
                </div>
              </Tilt3DCard>

              <Tilt3DCard
                intensity={12}
                delay={0.24}
                className="rounded-2xl bg-gradient-to-br from-[#A7F3D0] to-[#6EE7B7] p-4"
              >
                <div className="depth-layer-1">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#1E1B4B] bg-white text-emerald-700">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="mt-3 font-mono-tabular text-2xl font-extrabold text-[#1E1B4B]">
                    3D Charts
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-emerald-950">
                    Pop-out bars & rings
                  </div>
                </div>
              </Tilt3DCard>

              <Tilt3DCard
                intensity={12}
                delay={0.3}
                className="rounded-2xl bg-gradient-to-br from-[#FED7AA] to-[#FDBA74] p-4"
              >
                <div className="depth-layer-1">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#1E1B4B] bg-white text-orange-600">
                    <Star className="h-4 w-4 fill-orange-500" />
                  </div>
                  <div className="mt-3 font-mono-tabular text-2xl font-extrabold text-[#1E1B4B]">
                    C → I → A
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-orange-950">
                    Story-first playbook
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </div>

          {/* Right Side: Interactive 3D Notebook Sign-In Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <Tilt3DCard
              intensity={9}
              delay={0.12}
              className="w-full max-w-md rounded-3xl bg-white p-7 sm:p-8"
            >
              <div className="depth-layer-1">
                <div className="flex items-center justify-between">
                  <span className="rounded-lg border border-[#1E1B4B] bg-[#FCE7F3] px-2.5 py-0.5 text-xs font-bold text-[#BE185D]">
                    Student & HR Desk
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Google Sign-In</span>
                  </span>
                </div>

                <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#1E1B4B]">
                  Hop Into the Story Desk!
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Sign in with your Google account to unlock interactive 3D charts and retention notes.
                </p>

                {/* Mini Animated 3D Preview Strip */}
                <div className="mt-6 grid grid-cols-3 gap-2.5 rounded-2xl border-2 border-[#1E1B4B] bg-[#FFFBEB] p-3">
                  <div className="rounded-xl border border-[#1E1B4B] bg-white p-2.5 shadow-[2px_2px_0px_#1E1B4B]">
                    <div className="text-[10px] font-bold text-slate-500">Attrition</div>
                    <div className="mt-0.5 font-mono-tabular text-sm font-extrabold text-rose-600">
                      26.42%
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#1E1B4B] bg-white p-2.5 shadow-[2px_2px_0px_#1E1B4B]">
                    <div className="text-[10px] font-bold text-slate-500">Voluntary</div>
                    <div className="mt-0.5 font-mono-tabular text-sm font-extrabold text-violet-700">
                      23.17%
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#1E1B4B] bg-white p-2.5 shadow-[2px_2px_0px_#1E1B4B]">
                    <div className="text-[10px] font-bold text-slate-500">High Perf</div>
                    <div className="mt-0.5 font-mono-tabular text-sm font-extrabold text-emerald-600">
                      498
                    </div>
                  </div>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5 flex items-start gap-2.5 rounded-xl border-2 border-rose-600 bg-rose-50 p-3.5 text-xs text-rose-900"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <div className="font-bold">Sign-In Notice</div>
                      <p className="mt-0.5">{error}</p>
                    </div>
                  </motion.div>
                )}

                {/* Google Sign-In CTA */}
                <motion.button
                  type="button"
                  disabled={loading}
                  onClick={onGoogleLogin}
                  onMouseEnter={() => setHoveringBtn(true)}
                  onMouseLeave={() => setHoveringBtn(false)}
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="sticker-btn-3d mt-6 flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#1E1B4B] bg-gradient-to-r from-[#7C3AED] via-[#EC4899] to-[#F59E0B] px-5 py-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#1E1B4B] bg-white p-1">
                    <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                  </span>
                  <span>{loading ? 'Signing in with Google...' : 'Continue with Google'}</span>
                  <motion.span animate={{ x: hoveringBtn ? 5 : 0 }} transition={{ duration: 0.18 }}>
                    <ArrowRight className="h-4 w-4" />
                  </motion.span>
                </motion.button>

                <p className="mt-4 text-center text-xs font-medium text-slate-500">
                  Observation Period: 1 Apr 2025 – 31 Mar 2026 · Client-side 3D analytics
                </p>
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </div>
    </div>
  );
};
