import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/app/store/hooks';

interface PremiumGateProps {
  feature: string;
  description: string;
  children: React.ReactNode;
}

export const PremiumGate: React.FC<PremiumGateProps> = ({ feature, description, children }) => {
  const navigate = useNavigate();
  const { isPremium, statusLoaded } = useAppSelector((state) => state.subscription);

  if (!statusLoaded) {
    return <p className="py-16 text-center text-sm text-[var(--text-muted)]">Loading...</p>;
  }

  if (isPremium) {
    return <>{children}</>;
  }

  return (
    <div className="max-w-md mx-auto text-center py-16 space-y-4">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>
      <h2 className="text-xl font-black text-[var(--text-primary)]">{feature} is a Premium feature</h2>
      <p className="text-sm text-[var(--text-secondary)]">{description}</p>
      <button
        type="button"
        onClick={() => navigate('/dashboard/subscription')}
        className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
      >
        View Premium plans
      </button>
    </div>
  );
};