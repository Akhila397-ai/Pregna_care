import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../hooks/useAdmin';
import { AdminLayout } from '../components/AdminLayout';
import { StatCard } from '../components/StatCard';

const AdminDashboardPage = () => {
  const {
    admin,
    dashboardStats,
    statsLoading,
    statsError,
    users,
    doctors,
    premiumOverview,
    testRequestsSummary,
    getDashboardStats,
    getUsers,
    getDoctors,
    getPremiumOverview,
    getTestRequests,
  } = useAdmin();

  useEffect(() => {
    void getDashboardStats().catch(() => undefined);
    void getUsers(1, 5).catch(() => undefined);
    void getDoctors(1, 5).catch(() => undefined);
    void getPremiumOverview().catch(() => undefined);
    void getTestRequests({ page: 1, limit: 5, sort: 'newest' }).catch(() => undefined);
  }, [
    getDashboardStats,
    getUsers,
    getDoctors,
    getPremiumOverview,
    getTestRequests,
  ]);

  const totalUsers = dashboardStats?.totalUsers ?? 0;
  const totalDoctors = dashboardStats?.totalDoctors ?? 0;
  const pendingDoctors = dashboardStats?.pendingDoctors ?? 0;
  const approvedDoctors = dashboardStats?.approvedDoctors ?? 0;

  const recentRegistrations = users.slice(0, 5);
  const recentDoctorApplications = doctors.slice(0, 5);

  return (
    <AdminLayout>
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
              Dashboard Overview
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Welcome back,{' '}
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {admin?.name || 'Admin'}
              </span>
              . Here is an executive summary of the PregnaCare platform.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/doctors"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Review Applications</span>
            </Link>
          </div>
        </div>
      </div>

      {statsError && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          Failed to load dashboard statistics: {statsError}
          <button
            onClick={() => void getDashboardStats().catch(() => undefined)}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <Link to="/admin/users" className="block focus:outline-none">
          <StatCard
            title="Total Registered Users"
            value={statsLoading ? '...' : totalUsers}
            subtitle="Patients & expectant mothers"
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            }
            iconBgColor="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
            badge={{ text: 'Manage →', type: 'info' }}
          />
        </Link>

        <Link to="/admin/doctors" className="block focus:outline-none">
          <StatCard
            title="Doctor Applications"
            value={statsLoading ? '...' : totalDoctors}
            subtitle={`${pendingDoctors} pending · ${approvedDoctors} approved`}
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            }
            iconBgColor="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
            badge={{ text: `${pendingDoctors} Pending`, type: 'warning' }}
          />
        </Link>

        <Link to="/admin/premium" className="block focus:outline-none">
          <StatCard
            title="Active Premium Users"
            value={premiumOverview ? premiumOverview.premiumUsers : '...'}
            subtitle={`${premiumOverview?.activePlans ?? 0} active plans`}
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            iconBgColor="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
            badge={{ text: 'Premium →', type: 'success' }}
          />
        </Link>

        <Link to="/admin/tests-scans" className="block focus:outline-none">
          <StatCard
            title="Tests & Scans"
            value={testRequestsSummary ? testRequestsSummary.total : '...'}
            subtitle={`${testRequestsSummary?.reportSubmitted ?? 0} reports submitted`}
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            }
            iconBgColor="bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400"
            badge={{ text: 'Monitor →', type: 'neutral' }}
          />
        </Link>
      </div>

      {/* Quick Navigation Hub */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
        {[
          {
            title: 'User Management',
            description: 'Search, filter, block, unblock, or soft-delete patient accounts.',
            to: '/admin/users',
            cta: `Manage Users (${totalUsers})`,
          },
          {
            title: 'Doctor Management',
            description: 'Verify credentials, approve or reject applications, and manage doctor access.',
            to: '/admin/doctors',
            cta: `Manage Doctors (${pendingDoctors} Pending)`,
          },
          {
            title: 'Premium Management',
            description: 'Create and edit subscription plans, monitor active subscribers, and view verified revenue.',
            to: '/admin/premium',
            cta: 'Open Premium Management',
          },
          {
            title: 'User Growth Analytics',
            description: 'Track weekly, monthly, and yearly patient and doctor registration trends.',
            to: '/admin/user-growth',
            cta: 'View Growth Charts',
          },
          {
            title: 'Tests & Scans Management',
            description: 'Monitor doctor-ordered investigations, report uploads, and review statuses.',
            to: '/admin/tests-scans',
            cta: 'Open Tests & Scans',
          },
          {
            title: 'Doctor Reports',
            description: 'Inspect patient-submitted doctor issue reports and record administrative resolutions.',
            to: '/admin/doctor-reports',
            cta: 'Review Doctor Reports',
          },
        ].map((card) => (
          <div
            key={card.to}
            className="bg-[var(--bg-card)] rounded-2xl p-5 border border-[var(--border-primary)] shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition"
          >
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] mb-1">
                {card.title}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">
                {card.description}
              </p>
            </div>
            <Link
              to={card.to}
              className="inline-flex items-center justify-between px-3.5 py-2 rounded-xl bg-[var(--bg-muted)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-xs font-semibold transition border border-[var(--border-primary)]"
            >
              <span>{card.cta}</span>
              <span>→</span>
            </Link>
          </div>
        ))}
      </div>

      {/* Recent Registrations & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[var(--bg-card)] rounded-2xl p-5 border border-[var(--border-primary)] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Recent Registrations
            </h2>
            <Link
              to="/admin/users"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              View all →
            </Link>
          </div>
          {recentRegistrations.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              No recent patient registrations found.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-primary)]">
              {recentRegistrations.map((u) => (
                <li key={u._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)] truncate">
                      {u.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {u.email}
                    </p>
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)] flex-shrink-0">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-[var(--bg-card)] rounded-2xl p-5 border border-[var(--border-primary)] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Recent Doctor Activity
            </h2>
            <Link
              to="/admin/doctors"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              View all →
            </Link>
          </div>
          {recentDoctorApplications.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              No recent doctor applications found.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-primary)]">
              {recentDoctorApplications.map((d) => (
                <li key={d._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)] truncate">
                      {d.fullName || d.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {d.specialization}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold border border-[var(--border-primary)] bg-[var(--bg-muted)] text-[var(--text-secondary)] capitalize flex-shrink-0">
                    {d.status.replace(/_/g, ' ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboardPage;
