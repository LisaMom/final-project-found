import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import {
  Download, Users, Package, CheckCircle2, TrendingUp, ShieldCheck, FileSpreadsheet
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const AdminDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await api.get('/admin/stats');
        setStats(res.data);
      } catch (err) {
        console.error('Error fetching admin stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminStats();
  }, []);

  const handleExportCSV = () => {
    window.open('/api/admin/export-csv', '_blank');
  };

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Admin Access Required</h2>
        <p className="text-xs text-slate-500">You must be logged in as an administrator to view this control panel.</p>
      </div>
    );
  }

  if (loading || !stats) {
    return <div className="text-center py-16 text-xs text-slate-500">Loading analytics dashboard...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16">
      
      {/* Header & Export Button */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>ISTAD System Administration</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">{t('admin.title')}</h1>
          <p className="text-xs text-slate-500">Overview of institute item retrieval trends, user metrics, and location hotspots</p>
        </div>

        <Button variant="primary" icon={FileSpreadsheet} onClick={handleExportCSV}>
          {t('admin.exportData')}
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Total Reports</span>
          <p className="text-3xl font-black text-slate-900">{stats.totalPosts}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Items Returned</span>
          <p className="text-3xl font-black text-emerald-600">{stats.returnedCount}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Success Rate</span>
          <p className="text-3xl font-black text-teal-600">{stats.returnRate}%</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Registered Users</span>
          <p className="text-3xl font-black text-slate-900">{stats.usersCount}</p>
        </div>
      </div>

      {/* Recharts Monthly Trend */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">Monthly Item Activity Trend (Lost vs Found vs Returned)</h3>
        <div className="w-full h-72 pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.monthlyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip />
              <Area type="monotone" dataKey="found" stackId="1" stroke="#059669" fill="#10b981" fillOpacity={0.4} />
              <Area type="monotone" dataKey="lost" stackId="1" stroke="#d97706" fill="#f59e0b" fillOpacity={0.4} />
              <Area type="monotone" dataKey="returned" stackId="1" stroke="#0284c7" fill="#0284c7" fillOpacity={0.4} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recharts Bar Charts for Categories & Hotspots */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Category Breakdown Bar Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">Items by Category Breakdown</h3>
          <div className="w-full h-64 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.categoryStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} interval={0} angle={-15} textAnchor="end" />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Location Hotspots */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">Campus Location Hotspots</h3>
          <div className="space-y-3 pt-2">
            {stats.locationHotspots.map((spot, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs">
                <span className="font-semibold text-slate-800">{spot.location}</span>
                <span className="font-bold text-teal-700 bg-teal-100 px-2.5 py-1 rounded-full">{spot.count} items reported</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
