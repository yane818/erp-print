import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banknote, TrendingUp, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '../../lib/supabase';
import { formatPrice } from '../../lib/currency';
import { getDesignTypeKey } from '../../lib/helpers';

export default function Reports() {
  const { t } = useTranslation();
  const [revenue, setRevenue] = useState(0);
  const [expenses, setExpenses] = useState(0);
  const [monthlyData, setMonthlyData] = useState<{ month: string; revenue: number; expenses: number }[]>([]);
  const [expenseBreakdown, setExpenseBreakdown] = useState<{ name: string; value: number }[]>([]);
  const [revenueByType, setRevenueByType] = useState<{ name: string; value: number }[]>([]);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 6);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);

  useEffect(() => { fetchReportData(); }, [dateFrom, dateTo]);

  async function fetchReportData() {
    const [ordersRes, expensesRes] = await Promise.all([
      supabase.from('orders').select('total_amount, created_at, status, design_type')
        .in('status', ['delivered', 'archived'])
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo + 'T23:59:59'),
      supabase.from('expenses').select('amount, category, expense_date')
        .gte('expense_date', dateFrom)
        .lte('expense_date', dateTo),
    ]);

    const orders = ordersRes.data || [];
    const exps = expensesRes.data || [];

    const totalRev = orders.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const totalExp = exps.reduce((sum, e) => sum + Number(e.amount), 0);
    setRevenue(totalRev);
    setExpenses(totalExp);

    const monthMap: Record<string, { revenue: number; expenses: number }> = {};
    orders.forEach((o) => {
      const m = o.created_at.slice(0, 7);
      if (!monthMap[m]) monthMap[m] = { revenue: 0, expenses: 0 };
      monthMap[m].revenue += Number(o.total_amount);
    });
    exps.forEach((e) => {
      const m = e.expense_date.slice(0, 7);
      if (!monthMap[m]) monthMap[m] = { revenue: 0, expenses: 0 };
      monthMap[m].expenses += Number(e.amount);
    });
    setMonthlyData(
      Object.entries(monthMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, data]) => ({ month: month.slice(5), ...data }))
    );

    const catMap: Record<string, number> = {};
    exps.forEach((e) => { catMap[e.category] = (catMap[e.category] || 0) + Number(e.amount); });
    setExpenseBreakdown(Object.entries(catMap).map(([name, value]) => ({ name: t(`accounting.${name}`), value })));

    const typeMap: Record<string, number> = {};
    orders.forEach((o) => {
      const key = o.design_type;
      typeMap[key] = (typeMap[key] || 0) + Number(o.total_amount);
    });
    setRevenueByType(Object.entries(typeMap).map(([name, value]) => ({ name: t(getDesignTypeKey(name)), value })));
  }

  const profit = revenue - expenses;

  const summaryCards = [
    { label: t('accounting.totalRevenue'), value: formatPrice(revenue), icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600', valColor: 'text-emerald-600' },
    { label: t('accounting.totalExpenses'), value: formatPrice(expenses), icon: TrendingDown, color: 'bg-rose-50 text-rose-600', valColor: 'text-rose-600' },
    { label: t('accounting.netProfit'), value: formatPrice(profit), icon: Banknote, color: profit >= 0 ? 'bg-teal-50 text-teal-600' : 'bg-rose-50 text-rose-600', valColor: profit >= 0 ? 'text-teal-600' : 'text-rose-600' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('accounting.reports')}</h1>

      <div className="card p-4 flex flex-col sm:flex-row items-end gap-4">
        <div>
          <label className="label">{t('accounting.from')}</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label">{t('accounting.to')}</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">{card.label}</p>
                <p className={`text-2xl font-bold mt-1 ${card.valColor}`}>{card.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.color}`}>
                <card.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <h2 className="text-base font-semibold text-gray-900 mb-4">{t('accounting.monthlySummary')}</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <Tooltip />
              <Bar dataKey="revenue" fill="#0d9488" name={t('accounting.revenue')} radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" fill="#e11d48" name={t('accounting.expenses')} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">{t('accounting.expenseBreakdown')}</h2>
          {expenseBreakdown.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-gray-500 text-sm">{t('common.noData')}</div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseBreakdown} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} stroke="#94a3b8" width={100} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#e11d48" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">{t('accounting.revenueByType')}</h2>
          {revenueByType.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-gray-500 text-sm">{t('common.noData')}</div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByType} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} stroke="#94a3b8" width={100} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#0d9488" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
