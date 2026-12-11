import React from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BarChart3,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  LogOut,
  Power,
  TrendingUp,
  X,
} from 'lucide-react';
import { PageId } from '../types/hr';
import { WhimsicalLogo } from './WhimsicalLogo';

interface NavItem {
  id: PageId;
  label: string;
  subtitle: string;
  accentGradient: string;
  iconColor: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Executive Overview',
    subtitle: 'Story & 3D KPIs',
    accentGradient: 'from-[#7C3AED] to-[#EC4899]',
    iconColor: 'text-amber-300',
    icon: LayoutDashboard,
  },
  {
    id: 'attrition-analysis',
    label: 'Attrition Analysis',
    subtitle: 'Where exits happen',
    accentGradient: 'from-[#F43F5E] to-[#FB923C]',
    iconColor: 'text-rose-300',
    icon: BarChart3,
  },
  {
    id: 'workforce-insights',
    label: 'Workforce Insights',
    subtitle: 'Clues & patterns',
    accentGradient: 'from-[#8B5CF6] to-[#06B6D4]',
    iconColor: 'text-cyan-300',
    icon: TrendingUp,
  },
  {
    id: 'performance-retention',
    label: 'Performance & Retention',
    subtitle: 'Top talent watch',
    accentGradient: 'from-[#F59E0B] to-[#EC4899]',
    iconColor: 'text-yellow-300',
    icon: Award,
  },
  {
    id: 'exit-analysis',
    label: 'Exit Analysis',
    subtitle: 'Why folks leave',
    accentGradient: 'from-[#EC4899] to-[#8B5CF6]',
    iconColor: 'text-pink-300',
    icon: LogOut,
  },
  {
    id: 'action-plan',
    label: 'HR Action Plan',
    subtitle: 'Game plan & quests',
    accentGradient: 'from-[#10B981] to-[#0EA5E9]',
    iconColor: 'text-emerald-300',
    icon: ClipboardCheck,
  },
  {
    id: 'data-explorer',
    label: 'Data Explorer',
    subtitle: 'Raw study table',
    accentGradient: 'from-[#0EA5E9] to-[#6366F1]',
    iconColor: 'text-sky-300',
    icon: Database,
  },
];

interface UserSummary {
  displayName: string;
  email: string;
  photoURL: string | null;
}

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  datasetCount: number;
  fileName: string;
  user: UserSummary;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
  datasetCount,
  fileName,
  user,
  onSignOut,
}) => {
  const navContent = (
    <div className="flex h-full flex-col justify-between border-r-2 border-[#1E1B4B] bg-gradient-to-b from-[#1E1B4B] via-[#312E81] to-[#1E1B4B] text-slate-100">
      <div>
        <div className="flex items-center justify-between border-b border-white/15 px-4 py-4">
          <div className="flex items-center gap-3">
            <WhimsicalLogo size="sm" />
            <div>
              <div className="font-display text-base font-extrabold tracking-tight text-white">
                AttritionLens
              </div>
              <div className="text-[11px] font-semibold text-amber-300">
                Quirky Story Desk
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 space-y-1.5 px-3" aria-label="App modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  onSelectPage(item.id);
                  onCloseMobile();
                }}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  isActive ? 'text-white' : 'text-indigo-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebarActiveBg"
                    transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                    className={`absolute inset-0 rounded-xl border-2 border-white/40 bg-gradient-to-r ${item.accentGradient} shadow-md`}
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : `${item.iconColor} group-hover:text-white`
                  }`}
                />
                <div className="relative z-10 min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{item.label}</div>
                  <div
                    className={`truncate text-[11px] ${
                      isActive ? 'text-white/90' : 'text-indigo-200/70'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </nav>
      </div>

      {/* Bottom: Dataset + Signed-in Google User */}
      <div className="space-y-3 border-t border-white/15 px-4 py-4">
        <div className="rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs">
          <div className="font-bold text-amber-300">Notebook Dataset</div>
          <div className="mt-0.5 truncate text-white" title={fileName}>
            {fileName}
          </div>
          <div className="mt-0.5 font-mono-tabular text-[11px] text-cyan-200">
            {datasetCount.toLocaleString('en-IN')} records loaded
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="h-8 w-8 shrink-0 rounded-full border-2 border-amber-300 object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-amber-300 to-rose-400 text-xs font-extrabold text-[#1E1B4B]">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-white">{user.displayName}</div>
              <div className="truncate text-[10px] text-indigo-200">{user.email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-indigo-200 transition-colors hover:bg-rose-500/30 hover:text-white"
          >
            <Power className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1E1B4B]/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-2xl">{navContent}</aside>
        </div>
      )}
    </>
  );
};
