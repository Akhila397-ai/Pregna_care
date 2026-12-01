import React from 'react';

interface PatientPlaceholderViewProps {
    title: string;
    description: string;
}


export const PatientPlaceholderView: React.FC<PatientPlaceholderViewProps> = ({ title, description }) => (
     <div className="max-w-2xl mx-auto text-center py-16 space-y-3">
    <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">{title}</h1>
    <p className="text-sm text-[var(--text-secondary)]">{description}</p>
    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full">
      Coming soon
    </span>
  </div>
)