import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useSubscription } from '@/features/subscription/hooks/useSubscription';
import { confirmAction } from '@/shared/utils/confirmDialog';


interface PatientSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: string; // SVG path data (24x24 stroke icon)
  end?: boolean;
  premium?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const ICONS = {
  dashboard: 'M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10-3a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z',
  doctors: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  appointments: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  cycle: 'M12 3.5s6 6.2 6 10.5a6 6 0 11-12 0C6 9.7 12 3.5 12 3.5z',
  pregnancy: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z',
  symptoms: 'M3 17l6-6 4 4 8-8M14 7h7v7',
  records: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z',
  tests: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  care: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z',
  ai: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  schedule: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
  bell: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9',
  settings: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
  lock: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
} as const;

const Icon: React.FC<{ d: string; className?: string }> = ({ d, className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-150 ${
    isActive
      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold shadow-xs'
      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]/60'
  }`;

export const PatientSidebar: React.FC<PatientSidebarProps> = ({ isOpen, onClose }) => {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();

  // Wired to the real subscription state in the Subscription step.
  const {isPremium} = useSubscription();

  const handleLogout = async () => {
    const confirmed = await confirmAction({
      title: 'Log out of PregnaCare?',
      text: 'You will need to sign in again to access your dashboard.',
      confirmText: 'Log Out',
      variant: 'warning',
    });
    if (!confirmed) return;
    await logoutUser();
  };

  const go = (path: string) => {
    navigate(path);
    onClose();
  };

  const isPregnant = user?.onboardingType === 'pregnant';

  const sections: NavSection[] = [
    {
      title: 'Main Overview',
      items: [
        { name: 'Dashboard', path: '/dashboard', icon: ICONS.dashboard, end: true },
        { name: 'Doctors', path: '/dashboard/doctors', icon: ICONS.doctors },
        { name: 'Appointments', path: '/dashboard/appointments', icon: ICONS.appointments },
      ],
    },
    {
      title: 'Health Tracking',
      items: [
        isPregnant
          ? { name: 'Pregnancy Tracking', path: '/dashboard/pregnancy', icon: ICONS.pregnancy }
          : { name: 'Menstrual Tracking', path: '/dashboard/plan', icon: ICONS.cycle },
        { name: 'Symptoms', path: '/dashboard/symptoms', icon: ICONS.symptoms },
      ],
    },
    {
      title: 'Medical Hub',
      items: [
        { name: 'Medical Records', path: '/dashboard/records', icon: ICONS.records },
        { name: 'Tests & Scans', path: '/dashboard/tests-scans', icon: ICONS.tests },
        { name: 'Care', path: '/dashboard/care', icon: ICONS.care },
        { name: 'My Care Journey', path: '/dashboard/care-journey', icon: ICONS.pregnancy },
      ],
    },
    {
      title: 'Premium Tools',
      items: [
        { name: 'AI Assistant', path: '/dashboard/ai-assistant', icon: ICONS.ai, premium: true },
        { name: 'My Pregnancy Planner', path: '/dashboard/schedule', icon: ICONS.schedule, premium: true },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[var(--bg-surface)] border-r border-[var(--border-primary)] flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Brand */}
          <div className="h-18 px-6 flex items-center justify-between border-b border-[var(--border-primary)]/70">
            <div onClick={() => go('/dashboard')} className="flex items-center gap-3 cursor-pointer select-none group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-sm shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </div>
              <div>
                <span className="font-black text-[var(--text-primary)] text-lg tracking-tight block leading-tight">PregnaCare</span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 tracking-wider uppercase">Maternal Care</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition"
              aria-label="Close menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Grouped navigation */}
          <nav className="py-4 px-3.5 space-y-5">
            {sections.map((section) => (
              <div key={section.title} className="space-y-1">
                <p className="px-3 text-[11px] font-bold text-emerald-600/80 dark:text-emerald-400/80 uppercase tracking-wider mb-1.5">
                  {section.title}
                </p>
                {section.items.map((item) => (
                  <NavLink key={item.path} to={item.path} end={item.end} onClick={onClose} className={navLinkClass}>
                    {({ isActive }) => (
                      <>
                        <span className={isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-muted)]'}>
                          <Icon d={item.icon} />
                        </span>
                        <span className="flex-1">{item.name}</span>
                        {item.premium && !isPremium && (
                          <span className="text-[var(--text-muted)]" title="Premium feature">
                            <Icon d={ICONS.lock} className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            ))}

            <div className="pt-3 border-t border-[var(--border-primary)]/70">
              <NavLink to="/dashboard/notifications" onClick={onClose} className={navLinkClass}>
                <span className="text-[var(--text-muted)]"><Icon d={ICONS.bell} /></span>
                <span className="flex-1">Notifications</span>
              </NavLink>
            </div>
          </nav>
        </div>

        {/* Footer: user, settings, sign out */}
        <div className="p-3.5 border-t border-[var(--border-primary)] bg-[var(--bg-surface)]">
          <div className="p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)] shadow-xs space-y-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center border border-[var(--border-primary)] shrink-0">
                {user?.name?.charAt(0).toUpperCase() || 'P'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[var(--text-primary)] truncate leading-tight">
                  {user?.name || 'PregnaCare User'}
                </p>
                                {isPremium ? (
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 block leading-tight">
                    Premium Member
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => go('/dashboard/subscription')}
                    className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 block leading-tight hover:underline cursor-pointer"
                  >
                    Free Plan · Upgrade
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-[var(--border-primary)]/60 text-xs">
              <button
                type="button"
                onClick={() => go('/dashboard/settings')}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
              >
                <Icon d={ICONS.settings} className="w-3.5 h-3.5" /> Settings
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[11px] font-bold text-rose-600 hover:text-rose-700 transition cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};