import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Banknote, ClipboardList, Palette, Users, ArrowUpRight, Clock } from 'lucide-react';
import { formatPrice } from '../lib/currency';
import { getStatusKey, getDesignTypeKey } from '../lib/helpers';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '../lib/supabase';
import StatusBadge from '../components/ui/StatusBadge';
import { format, subDays, isAfter } from 'date-fns';
import type { Order } from '../types';

interface DashboardStats {
  monthlyRevenue: number;
  totalOrders: number;
  activeDesigns: number;
  totalCustomers: number;
}

const ACTIVE_STATUSES = ['assigned', 'in_progress', 'approval_pending', 'revision_requested'];

export default function Dashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({ monthlyRevenue: 0, totalOrders: 0, activeDesigns: 0, totalCustomers: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState<Order[]>([]);
  const [ordersByStatus, setOrdersByStatus] = useState<{ status: string; count: number; label: string }[]>([]);
  const [revenueData, setRevenueData] = useState<{ name: string; revenue: number }[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [ordersRes, customersRes, recentRes] = await Promise.all([
      supabase.from('orders').select('status, total_amount, payment_status, created_at, deadline'),
      supabase.from('customers').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('*, customers(full_name)').order('created_at', { ascending: false }).limit(5),
    ]);

    const orders = ordersRes.data || [];
    const monthlyOrders = orders.filter((o) => o.created_at >= startOfMonth);
    const monthlyRevenue = monthlyOrders
      .filter((o) => o.status === 'delivered' || o.status === 'archived')
      .reduce((sum, o) => sum + Number(o.total_amount), 0);

    const activeDesigns = orders.filter((o) => ACTIVE_STATUSES.includes(o.status)).length;

    setStats({
      monthlyRevenue,
      totalOrders: orders.length,
      activeDesigns,
      totalCustomers: customersRes.count || 0,
    });

    setRecentOrders(recentRes.data || []);

    const deadlineOrders = orders
      .filter((o) => o.deadline && isAfter(new Date(o.deadline), now) && !['delivered', 'archived', 'cancelled'].includes(o.status))
      .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
      .slice(0, 5);
    setUpcomingDeadlines(deadlineOrders as Order[]);

    const statusCounts: Record<string, number> = {};
    orders.forEach((o) => {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    });
    setOrdersByStatus(
      Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count,
        label: status,
      }))
    );

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(now, 6 - i);
      return format(d, 'yyyy-MM-dd');
    });
    const revByDay: Record<string, number> = {};
    last7Days.forEach((d) => (revByDay[d] = 0));
    orders
      .filter((o) => o.status === 'delivered' || o.status === 'archived')
      .forEach((o) => {
        const day = o.created_at.split('T')[0];
        if (revByDay[day] !== undefined) revByDay[day] += Number(o.total_amount);
      });
    setRevenueData(last7Days.map((d) => ({ name: d.slice(5), revenue: revByDay[d] })));
  }

  const statCards = [
    { label: t('dashboard.monthlyRevenue'), value: formatPrice(stats.monthlyRevenue), icon: Banknote, color: 'bg-teal-50 text-teal-600' },
    { label: t('dashboard.totalOrders'), value: stats.totalOrders.toString(), icon: ClipboardList, color: 'bg-blue-50 text-blue-600' },
    { label: t('dashboard.activeDesigns'), value: stats.activeDesigns.toString(), icon: Palette, color: 'bg-amber-50 text-amber-600' },
    { label: t('dashboard.totalCustomers'), value: stats.totalCustomers.toString(), icon: Users, color: 'bg-emerald-50 text-emerald-600' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('dashboard.title')}</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">{card.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.color}`}>
                <card.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">{t('dashboard.revenueOverview')}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#0d9488" strokeWidth={2} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">{t('dashboard.ordersByStatus')}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordersByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">{t('dashboard.recentOrders')}</h2>
            <button onClick={() => navigate('/orders')} className="text-sm text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1">
              {t('dashboard.viewAll')} <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <p className="p-5 text-sm text-gray-500">{t('common.noData')}</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="px-5 py-3.5 flex items-center justify-between cursor-pointer hover:bg-gray-50/50 transition-colors"
                  onClick={() => navigate(`/orders/${order.id}`)}
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{order.order_number}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {(order as any).customers?.full_name || '-'} &middot; {t(getDesignTypeKey(order.design_type))}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-900">{formatPrice(order.total_amount)}</span>
                    <StatusBadge status={order.status} label={t(getStatusKey(order.status))} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">{t('dashboard.upcomingDeadlines')}</h2>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="p-5 text-sm text-gray-500">{t('common.noData')}</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {upcomingDeadlines.map((order) => (
                <div
                  key={order.id}
                  className="px-5 py-3.5 flex items-center justify-between cursor-pointer hover:bg-gray-50/50 transition-colors"
                  onClick={() => navigate(`/orders/${order.id}`)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center">
                      <Clock className="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{order.order_number}</p>
                      <p className="text-xs text-gray-500">{t(getStatusKey(order.status))}</p>
                    </div>
                  </div>
                  <div className="text-end">
                    <p className="text-sm font-medium text-gray-900">
                      {order.deadline ? format(new Date(order.deadline), 'MMM dd, yyyy') : '-'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
