import React from 'react';
import { ShieldCheck, UserCheck, AlertCircle, CheckCircle2, Clock } from 'lucide-react';

export const Badge = ({ variant = 'default', children, className = '' }) => {
  const badgeMap = {
    lost: {
      bg: 'bg-amber-100 text-amber-800 border-amber-200',
      label: 'LOST / បាត់បង់',
    },
    found: {
      bg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      label: 'FOUND / រើសបាន',
    },
    istad_verified: {
      bg: 'bg-teal-50 text-teal-700 border-teal-200 font-semibold',
      icon: ShieldCheck,
      label: 'ISTAD Verified',
    },
    public: {
      bg: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: UserCheck,
      label: 'Public',
    },
    pending: {
      bg: 'bg-yellow-50 text-yellow-800 border-yellow-200',
      icon: Clock,
      label: 'Pending Approval',
    },
    claimed: {
      bg: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: CheckCircle2,
      label: 'Claimed',
    },
    returned: {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold',
      icon: CheckCircle2,
      label: 'Returned',
    },
    good_samaritan: {
      bg: 'bg-purple-100 text-purple-800 border-purple-200 font-semibold',
      icon: ShieldCheck,
      label: 'Good Samaritan Badge',
    }
  };

  const style = badgeMap[variant] || { bg: 'bg-slate-100 text-slate-700 border-slate-200' };
  const Icon = style.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs border ${style.bg} ${className}`}>
      {Icon && <Icon className="w-3.5 h-3.5" />}
      <span>{children || style.label}</span>
    </span>
  );
};
