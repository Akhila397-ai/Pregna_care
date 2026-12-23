import React from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { AdminPremiumSection } from '../components/AdminPremiumSection';

const AdminPremiumPage: React.FC = () => {
  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          Premium Management
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Configure Pregnancy Planner plans, monitor active subscriptions, and track verified Razorpay revenue.
        </p>
      </div>

      <AdminPremiumSection />
    </AdminLayout>
  );
};

export default AdminPremiumPage;
