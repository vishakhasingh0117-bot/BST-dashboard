import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, RefreshCw, Sparkles, X } from 'lucide-react';
import { AnalyticsSummary, DatasetMeta, FilterState } from '../types/hr';
import { formatPercent, formatTenureYears } from '../utils/formatters';

interface ExecutiveSummaryModalProps {
  open: boolean;
  onClose: () => void;
  analytics: AnalyticsSummary;
  filters: FilterState;
  meta: DatasetMeta;
  onDownloadBrief: () => void;
}

type SummaryStyle = 'tldr' | 'brief' | 'checklist';
type FocusLens = 0 | 1 | 2;

const LENS_LABELS = ['Overall Hotspots', 'Top Talent Risk', 'Exit Drivers'] as const;

export const ExecutiveSummaryModal: React.FC<ExecutiveSummaryModalProps> = ({
  open,
  onClose,
  analytics,
  filters,
  meta,
  onDownloadBrief,
}) => {
  const [style, setStyle] = useState<SummaryStyle>('tldr');
  const [lens, setLens] = useState<FocusLens>(0);
  const [copied, setCopied] = useState(false);

  const generated = useMemo(() => {
    const { kpis, byDepartment, byLocation, byTenureBand, exitAnalysis, highPerformers, actionPlan } =
      analytics;
    const reliableDepts = byDepartment.filter((d) => !d.smallSample);
    const topDept = (reliableDepts.length > 0 ? reliableDepts : byDepartment)[0];
    const topLoc = byLocation.filter((l) => !l.smallSample)[0] ?? byLocation[0];
    const topTenure = [...byTenureBand]
      .filter((t) => !t.smallSample)
      .sort((a, b) => b.attritionRate - a.attritionRate)[0];
    const topReason = exitAnalysis.reasons[0];
    const secondReason = exitAnalysis.reasons[1];

    const scopeParts: string[] = [];
    if (filters.department !== 'All') scopeParts.push(filters.department);
    if (filters.jobLevel !== 'All') scopeParts.push(filters.jobLevel);
    if (filters.location !== 'All') scopeParts.push(filters.location);
    if (filters.workMode !== 'All') scopeParts.push(filters.workMode);
    const scopeTag = scopeParts.length > 0 ? scopeParts.join(' · ') : 'All Workforce';

    const tldrCards =
      lens === 0
        ? [
            {
              tag: 'Pulse',
              bg: 'bg-[#EEF2FF]',
              text: `${formatPercent(kpis.overallAttritionRate)} attrition (${kpis.totalExits}/${kpis.totalHeadcount}) — ${formatPercent(kpis.voluntaryShareOfExits)} voluntary.`,
            },
            {
              tag: 'Hotspot',
              bg: 'bg-[#FFE4E6]',
              text: `${topDept ? `${topDept.label} (${formatPercent(topDept.attritionRate)})` : '—'} & ${topLoc ? `${topLoc.label} (${formatPercent(topLoc.attritionRate)})` : '—'} lead exits.`,
            },
            {
              tag: 'Next Move',
              bg: 'bg-[#D1FAE5]',
              text: actionPlan[0]?.title ?? 'Prioritise targeted retention check-ins.',
            },
          ]
        : lens === 1
        ? [
            {
              tag: 'Top Talent',
              bg: 'bg-[#FEF3C7]',
              text: `${highPerformers.exits} of ${highPerformers.total} high performers left (${formatPercent(highPerformers.attritionRate)}).`,
            },
            {
              tag: 'Early Tenure',
              bg: 'bg-[#FCE7F3]',
              text: `Leaver avg tenure is ${formatTenureYears(kpis.avgTenureLeavers)}${topTenure ? `; peak band ${topTenure.label} at ${formatPercent(topTenure.attritionRate)}` : ''}.`,
            },
            {
              tag: 'Priority',
              bg: 'bg-[#D1FAE5]',
              text: actionPlan[1]?.title ?? actionPlan[0]?.title ?? 'Protect Rating 4–5 career paths.',
            },
          ]
        : [
            {
              tag: 'Top Driver',
              bg: 'bg-[#E0F2FE]',
              text: topReason
                ? `#1 exit reason: ${topReason.reason} (${topReason.count} exits, ${formatPercent(topReason.shareOfExits)}).`
                : 'No exit reason data in scope.',
            },
            {
              tag: 'Runner-Up',
              bg: 'bg-[#EDE9FE]',
              text: secondReason
                ? `#2 driver: ${secondReason.reason} (${secondReason.count} exits, ${formatPercent(secondReason.shareOfExits)}).`
                : 'Focus on top voluntary driver.',
            },
            {
              tag: 'Action',
              bg: 'bg-[#D1FAE5]',
              text: actionPlan[0]?.suggestedKpi ?? 'Track monthly voluntary exit rate.',
            },
          ];

    const briefParagraph =
      lens === 0
        ? `Across ${kpis.totalHeadcount.toLocaleString('en-IN')} employees (${scopeTag}), AttritionLens recorded ${kpis.totalExits} exits (${formatPercent(kpis.overallAttritionRate)}), with ${formatPercent(kpis.voluntaryShareOfExits)} voluntary. Attrition concentrates in ${topDept?.label ?? 'key teams'} (${topDept ? formatPercent(topDept.attritionRate) : '—'}) and ${topLoc?.label ?? 'major hubs'} (${topLoc ? formatPercent(topLoc.attritionRate) : '—'}). Immediate focus: ${actionPlan[0]?.title ?? 'targeted retention interventions'}.`
        : lens === 1
        ? `High-performer (Rating 4–5) turnover stands at ${formatPercent(highPerformers.attritionRate)} (${highPerformers.exits} exits out of ${highPerformers.total}), while average leaver tenure is ${formatTenureYears(kpis.avgTenureLeavers)}.${topTenure ? ` The ${topTenure.label} cohort sees the sharpest churn at ${formatPercent(topTenure.attritionRate)}.` : ''} HR should prioritise stay interviews and growth calibration for top-rated staff.`
        : `Voluntary departures account for ${kpis.voluntaryExits} of ${kpis.totalExits} exits${topReason ? `, led by "${topReason.reason}" (${formatPercent(topReason.shareOfExits)})` : ''}${secondReason ? ` followed by "${secondReason.reason}" (${formatPercent(secondReason.shareOfExits)})` : ''}. Linking exit patterns to ${actionPlan[0]?.suggestedKpi ?? 'voluntary retention KPIs'} provides an actionable quarterly benchmark.`;

    const checklist = actionPlan.map((a, idx) => ({
      step: idx + 1,
      title: a.title,
      kpi: a.suggestedKpi,
      priority: a.priority,
    }));

    const copyText =
      style === 'tldr'
        ? `AttritionLens Summary (${scopeTag} · ${meta.reportingPeriodLabel})\n` +
          tldrCards.map((c) => `• ${c.tag}: ${c.text}`).join('\n')
        : style === 'brief'
        ? `AttritionLens Executive Brief (${scopeTag} · ${meta.reportingPeriodLabel})\n${briefParagraph}`
        : `AttritionLens Action Checklist (${scopeTag})\n` +
          checklist.map((c) => `${c.step}. ${c.title} [KPI: ${c.kpi}]`).join('\n');

    return { scopeTag, tldrCards, briefParagraph, checklist, copyText };
  }, [analytics, filters, meta, lens, style]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generated.copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard denied in restricted iframe
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B4B]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exec-summary-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="w-full max-w-2xl rounded-3xl border-2 border-[#1E1B4B] bg-[#FFFDF7] shadow-[8px_8px_0px_#1E1B4B]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b-2 border-[#1E1B4B] bg-gradient-to-r from-[#7C3AED] via-[#EC4899] to-[#F59E0B] px-6 py-4 rounded-t-[22px] text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#1E1B4B] bg-[#FDE047] text-[#1E1B4B]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 id="exec-summary-modal-title" className="font-display text-base font-extrabold">
                    Executive Summary Generator
                  </h2>
                  <p className="text-[11px] font-semibold text-amber-100">
                    {generated.scopeTag} · {LENS_LABELS[lens]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border-2 border-[#1E1B4B] bg-white p-1.5 text-[#1E1B4B] hover:bg-amber-100"
                aria-label="Close summary generator"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Format Switcher + Angle Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border-2 border-[#1E1B4B] bg-white p-1">
                  {[
                    { id: 'tldr' as const, label: 'TL;DR Cards' },
                    { id: 'brief' as const, label: 'Board Brief' },
                    { id: 'checklist' as const, label: 'Action List' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStyle(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        style === tab.id
                          ? 'bg-[#1E1B4B] text-white'
                          : 'text-[#1E1B4B] hover:bg-amber-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setLens((prev) => ((prev + 1) % 3) as FocusLens)}
                  className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#FEF08A] px-3 py-1.5 text-xs font-extrabold text-[#1E1B4B]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Switch Angle</span>
                </button>
              </div>

              {/* Generated Output */}
              <AnimatePresence mode="wait">
                {style === 'tldr' && (
                  <motion.div
                    key={`tldr-${lens}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                  >
                    {generated.tldrCards.map((card, idx) => (
                      <motion.div
                        key={card.tag}
                        initial={{ opacity: 0, scale: 0.94, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ delay: idx * 0.06, type: 'spring', stiffness: 320, damping: 24 }}
                        className={`rounded-2xl border-2 border-[#1E1B4B] ${card.bg} p-4 shadow-[3px_3px_0px_#1E1B4B]`}
                      >
                        <span className="inline-block rounded-md border border-[#1E1B4B] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#1E1B4B]">
                          {card.tag}
                        </span>
                        <p className="mt-2 text-xs font-semibold leading-relaxed text-[#1E1B4B]">
                          {card.text}
                        </p>
                      </motion.div>
                    ))}
                  </motion.div>
                )}

                {style === 'brief' && (
                  <motion.div
                    key={`brief-${lens}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-2xl border-2 border-[#1E1B4B] bg-white p-5 shadow-[3px_3px_0px_#1E1B4B]"
                  >
                    <p className="text-sm font-medium leading-relaxed text-[#1E1B4B]">
                      {generated.briefParagraph}
                    </p>
                  </motion.div>
                )}

                {style === 'checklist' && (
                  <motion.div
                    key={`checklist-${lens}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2.5"
                  >
                    {generated.checklist.map((item, idx) => (
                      <motion.div
                        key={item.step}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05, duration: 0.2 }}
                        className="flex items-start gap-3 rounded-2xl border-2 border-[#1E1B4B] bg-white p-3.5 shadow-[3px_3px_0px_#1E1B4B]"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#1E1B4B] bg-[#34D399] font-mono-tabular text-xs font-extrabold text-[#1E1B4B]">
                          {item.step}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#1E1B4B]">{item.title}</div>
                          <div className="mt-0.5 text-[11px] font-semibold text-violet-700">
                            KPI: {item.kpi}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2 border-t-2 border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#A7F3D0] px-3.5 py-2 text-xs font-extrabold text-[#1E1B4B]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
                </button>
                <button
                  type="button"
                  onClick={onDownloadBrief}
                  className="sticker-btn-3d inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1B4B] bg-[#DDD6FE] px-3.5 py-2 text-xs font-extrabold text-[#1E1B4B]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .txt</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
