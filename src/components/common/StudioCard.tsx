import React from 'react';
import { motion } from 'framer-motion';

interface StudioCardProps {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  onClick?: () => void;
}

export const StudioCard: React.FC<StudioCardProps> = ({ children, className = '', glow = false, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl p-5 transition-all duration-200 ${
        glow ? 'studio-panel-glow' : 'studio-panel'
      } ${onClick ? 'cursor-pointer hover:border-violet-400/40 hover:-translate-y-0.5' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

interface PageHeaderProps {
  title: string;
  subtitle: string;
  badge?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, badge, actions }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6"
    >
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-slate-900 via-violet-700 to-cyan-600 dark:from-white dark:via-violet-200 dark:to-cyan-300 bg-clip-text text-transparent">
            {title}
          </h1>
          {badge && (
            <span className="px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300 border border-violet-500/30">
              {badge}
            </span>
          )}
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">{subtitle}</p>
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </motion.div>
  );
};
