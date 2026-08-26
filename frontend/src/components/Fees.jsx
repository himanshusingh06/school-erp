import React from 'react';
import { useOutletContext, Navigate } from 'react-router-dom';
import FeesManager from './FeesManager';
import MyFees from './MyFees';

const Fees = () => {
  const { user, token } = useOutletContext();

  if (!user) {
    return <div className="p-4 text-slate-500 animate-in fade-in">Loading user details...</div>;
  }

  if (user.role === "admin") {
    return <FeesManager />;
  }

  if (user.role === "student") {
    return <MyFees />;
  }

  if (user.role === "accountant") {
    return <Navigate to="/dashboard/fees/collect" replace />;
  }

  return (
    <div className="p-6">
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 shadow-sm">
        Access Denied. You do not have permission to view fees.
      </div>
    </div>
  );
};

export default Fees;
