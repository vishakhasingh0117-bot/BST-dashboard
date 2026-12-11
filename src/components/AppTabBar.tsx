import React from 'react';
import { motion } from 'motion/react';

export interface AppTabItem<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

interface AppTabBarProps<T extends string> {
  tabs: AppTabItem<T>[];
  activeTab: T;
  onChangeTab: (tab: T) => void;
  layoutGroupId: string;
}

export function AppTabBar<T extends string>({
  tabs,
  activeTab,
  onChangeTab,
  layoutGroupId,
}: AppTabBarProps<T>) {
  return (
    <div
      role="tablist"
      className="inline-flex flex-wrap items-center gap-2 rounded-2xl border-2 border-[#1E1B4B] bg-white p-1.5 shadow-[4px_4px_0px_#1E1B4B]"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <motion.button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onChangeTab(tab.id)}
            className={`relative rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
              isActive ? 'text-white' : 'text-[#1E1B4B] hover:bg-amber-100/70'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                className="absolute inset-0 rounded-xl border-2 border-[#1E1B4B] bg-gradient-to-r from-[#7C3AED] via-[#EC4899] to-[#F59E0B] shadow-xs"
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`font-mono-tabular text-[11px] ${
                    isActive ? 'text-amber-100' : 'text-violet-600'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
