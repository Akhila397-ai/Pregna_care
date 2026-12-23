import React from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { AdminUserGrowthSection } from '../components/AdminUserGrowthSection';

const AdminUserGrowthPage: React.FC = () => {
  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          User Growth Analytics
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Analyze patient and doctor registration trends across weekly, monthly, and yearly windows.
        </p>
      </div>

      <AdminUserGrowthSection />
    </AdminLayout>
  );
};

export default AdminUserGrowthPage;
