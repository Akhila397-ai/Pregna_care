import React from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { AdminDoctorReportsOverviewSection } from '../components/AdminDoctorReportsOverviewSection';

const AdminDoctorReportsPage: React.FC = () => {
  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          Doctor Reports Overview
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Monitor aggregate operational report statistics and submission trends.
        </p>
      </div>

      <AdminDoctorReportsOverviewSection />
    </AdminLayout>
  );
};

export default AdminDoctorReportsPage;
