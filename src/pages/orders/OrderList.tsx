import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { formatPrice } from '../../lib/currency';
import { useAuthStore } from '../../store/authStore';
import { getStatusKey, getDesignTypeKey, getPriorityKey, getPaymentStatusKey, getSourceKey } from '../../lib/helpers';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';
import { format } from 'date-fns';
import type { Order, Customer, DesignType, Priority, PaymentStatus, OrderSource, OrderStatus } from '../../types';

const ORDER_STATUSES: OrderStatus[] = ['submitted', 'review', 'assigned', 'in_progress', 'approval_pending', 'revision_requested', 'delivered', 'archived', 'cancelled'];
const DESIGN_TYPES: DesignType[] = ['logo', 'branding', 'packaging', 'flyer', 'banner', 'social_media', 'business_card', 'brochure', 'poster', 'other'];
const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent'];
const PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'partial', 'paid'];
const SOURCES: OrderSource[] = ['manual', 'website', 'referral', 'social_media'];

const emptyForm = {
  customer_id: '',
  design_type: 'logo' as DesignType,
  priority: 'medium' as Priority,
  total_amount: 0,
  discount: 0,
  tax: 0,
  deadline: '',
  payment_status: 'unpaid' as PaymentStatus,
  source: 'manual' as OrderSource,
  design_notes: '',
  notes: '',
};

export default function OrderList() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true);
    const [ordersRes, custRes] = await Promise.all([
      supabase.from('orders').select('*, customers(full_name), profiles!orders_assigned_to_fkey(full_name)').order('created_at', { ascending: false }),
      supabase.from('customers').select('*').order('full_name'),
    ]);
    setOrders(ordersRes.data || []);
    setCustomers(custRes.data || []);
    setLoading(false);
  }

  function openCreate() {
    setForm(emptyForm);
    setShowForm(true);
  }

  function computeTotal() {
    return form.total_amount - form.discount + form.tax;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await supabase.from('orders').insert({
      customer_id: form.customer_id || null,
      design_type: form.design_type,
      priority: form.priority,
      total_amount: computeTotal(),
      discount: form.discount,
      tax: form.tax,
      deadline: form.deadline || null,
      payment_status: form.payment_status,
      source: form.source,
      design_notes: form.design_notes || null,
      notes: form.notes || null,
      created_by: user?.id,
    });
    setSaving(false);
    setShowForm(false);
    fetchData();
  }

  const filtered = orders.filter((o) => {
    const custName = (o as any).customers?.full_name || '';
    const matchSearch = o.order_number.toLowerCase().includes(search.toLowerCase()) || custName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const matchType = typeFilter === 'all' || o.design_type === typeFilter;
    const matchPriority = priorityFilter === 'all' || o.priority === priorityFilter;
    return matchSearch && matchStatus && matchType && matchPriority;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">{t('orders.title')}</h1>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" />{t('orders.addOrder')}</button>
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('common.search')} className="input ps-9" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto min-w-[140px]">
            <option value="all">{t('common.allStatuses')}</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{t(getStatusKey(s))}</option>)}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input w-auto min-w-[140px]">
            <option value="all">{t('common.allTypes')}</option>
            {DESIGN_TYPES.map((dt) => <option key={dt} value={dt}>{t(getDesignTypeKey(dt))}</option>)}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="input w-auto min-w-[130px]">
            <option value="all">{t('common.allPriorities')}</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{t(getPriorityKey(p))}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="table-header">{t('orders.orderNumber')}</th>
                <th className="table-header">{t('orders.customer')}</th>
                <th className="table-header">{t('orders.designType')}</th>
                <th className="table-header">{t('orders.priority')}</th>
                <th className="table-header">{t('common.status')}</th>
                <th className="table-header">{t('orders.payment')}</th>
                <th className="table-header">{t('orders.deadline')}</th>
                <th className="table-header">{t('orders.totalAmount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="table-cell text-center text-gray-500">{t('common.loading')}</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="table-cell text-center text-gray-500">{t('common.noData')}</td></tr>
              ) : (
                filtered.map((o) => (
                  <tr
                    key={o.id}
                    className="hover:bg-gray-50/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/orders/${o.id}`)}
                  >
                    <td className="table-cell font-medium text-gray-900">{o.order_number}</td>
                    <td className="table-cell">{(o as any).customers?.full_name || '-'}</td>
                    <td className="table-cell">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700">
                        {t(getDesignTypeKey(o.design_type))}
                      </span>
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={o.priority} label={t(getPriorityKey(o.priority))} type="priority" />
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={o.status} label={t(getStatusKey(o.status))} type="order" />
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={o.payment_status} label={t(getPaymentStatusKey(o.payment_status))} type="payment" />
                    </td>
                    <td className="table-cell text-gray-500">
                      {o.deadline ? format(new Date(o.deadline), 'MMM dd, yyyy') : '-'}
                    </td>
                    <td className="table-cell font-medium">{formatPrice(o.total_amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={t('orders.addOrder')} size="xl">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">{t('orders.customer')}</label>
              <select value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} className="input">
                <option value="">{t('orders.selectCustomer')}</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('orders.designType')} *</label>
              <select value={form.design_type} onChange={(e) => setForm({ ...form, design_type: e.target.value as DesignType })} className="input" required>
                {DESIGN_TYPES.map((dt) => <option key={dt} value={dt}>{t(getDesignTypeKey(dt))}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('orders.priority')}</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })} className="input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{t(getPriorityKey(p))}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('orders.source')}</label>
              <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as OrderSource })} className="input">
                {SOURCES.map((s) => <option key={s} value={s}>{t(getSourceKey(s))}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t('orders.deadline')}</label>
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">{t('orders.payment')}</label>
              <select value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: e.target.value as PaymentStatus })} className="input">
                {PAYMENT_STATUSES.map((ps) => <option key={ps} value={ps}>{t(getPaymentStatusKey(ps))}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">{t('orders.amount')} *</label>
              <input type="number" step="0.01" value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: parseFloat(e.target.value) || 0 })} className="input" required />
            </div>
            <div>
              <label className="label">{t('orders.discount')}</label>
              <input type="number" step="0.01" value={form.discount} onChange={(e) => setForm({ ...form, discount: parseFloat(e.target.value) || 0 })} className="input" />
            </div>
            <div>
              <label className="label">{t('orders.tax')}</label>
              <input type="number" step="0.01" value={form.tax} onChange={(e) => setForm({ ...form, tax: parseFloat(e.target.value) || 0 })} className="input" />
            </div>
          </div>

          <div className="card p-3 bg-gray-50 border border-gray-200">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 font-medium">{t('orders.totalAmount')}</span>
              <span className="font-bold text-gray-900">{formatPrice(computeTotal())}</span>
            </div>
          </div>

          <div>
            <label className="label">{t('orders.designNotes')}</label>
            <textarea value={form.design_notes} onChange={(e) => setForm({ ...form, design_notes: e.target.value })} className="input" rows={2} />
          </div>

          <div>
            <label className="label">{t('common.notes')}</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={2} />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">{t('common.cancel')}</button>
            <button type="submit" disabled={saving} className="btn-primary">{t('common.save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
