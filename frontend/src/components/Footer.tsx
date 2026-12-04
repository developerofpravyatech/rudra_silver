import React from 'react';

const Divider: React.FC = () => (
  <span className="text-slate-300 dark:text-white/20 select-none" aria-hidden="true">
    |
  </span>
);

export const Footer: React.FC = () => {
  return (
    <footer className="shrink-0 border-t border-slate-200 dark:border-white/[0.07] bg-white dark:bg-[#0b0e13] transition-colors duration-150">
      <div className="overflow-x-auto">
        <div className="w-max mx-auto flex items-center gap-x-2.5 px-4 py-2 text-[11px] sm:text-xs whitespace-nowrap">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Crafted by Pravya Tech Solutions Pvt Ltd
          </span>
          <span className="text-slate-500 dark:text-slate-400">· © 2026</span>
          <Divider />
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
            <span aria-hidden="true">🇮🇳</span>
            <span>
              618 Level, 6, 150 Feet Ring Rd, opp. Trilok Apartment, near Big Bazar Road,
              Jagannath Plot, Rajkot, Gujarat 360005
            </span>
          </span>
          <Divider />
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
            <span aria-hidden="true">🇺🇸</span>
            <span>1250 Welton St, Denver, CO 80204, USA</span>
          </span>
        </div>
      </div>
    </footer>
  );
};
