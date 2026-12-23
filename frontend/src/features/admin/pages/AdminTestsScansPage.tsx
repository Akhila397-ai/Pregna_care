import React from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { AdminTestsMonitorSection } from '@/features/tests/components/AdminTestsMonitorSection';

const AdminTestsScansPage: React.FC = () => {
  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          Tests &amp; Scans Management
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Read-only platform monitoring of doctor-requested investigations, report uploads, and review statuses.
        </p>
      </div>

      <AdminTestsMonitorSection />
    </AdminLayout>
  );
};

export default AdminTestsScansPage;
