import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Home, ArrowLeft } from 'lucide-react';

interface NotFoundPageProps {
  onGoHome: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onGoHome }) => {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
      <div className="luxury-card-gold rounded-2xl p-6 sm:p-10 max-w-md w-full text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/40 flex items-center justify-center text-amber-700 dark:text-amber-300 mb-5">
          <Compass className="w-7 h-7" />
        </div>

        <div className="gold-gradient-text text-4xl font-extrabold tracking-widest font-serif">
          404
        </div>
        <h1 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
          Page Not Found
        </h1>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          The page you are looking for does not exist or may have been moved.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#1a1405] text-xs font-bold shadow-sm transition"
          >
            <Home className="w-4 h-4" />
            Go to Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-amber-300 dark:hover:border-amber-400/40 hover:text-amber-700 dark:hover:text-amber-300 text-xs font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
};
