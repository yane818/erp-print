import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Search, Pencil, Trash2, Receipt } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatPrice } from '../../lib/currency';
import { useAuthStore } from '../../store/authStore';
import Modal from '../../components/ui/Modal';
import type { Expense } from '../../types';

const CATEGORIES = ['materials', 'labor', 'utilities', 'rent', 'marketing', 'software', 'maintenance', 'other'] as const;

const emptyForm = {
  title: '',
  amount: 0,
  category: 'materials',
  description: '',
  expense_date: new Date().toISOString().split('T')[0],
  receipt_url: '',
};

export default function ExpenseList() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Expense | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchExpenses(); }, []);

  async function fetchExpenses() {
    setLoading(true);
    const { data } = await supabase.from('expenses').select('*').order('expense_date', { ascending: false });
    setExpenses(data || []);
    setLoading(false);
  }

  function openCreate() { setEditItem(null); setForm(emptyForm); setShowForm(true); }

  function openEdit(exp: Expense) {
    setEditItem(exp);
    setForm({
      title: exp.title,
      amount: exp.amount,
      category: exp.category,
      description: exp.description || '',
      expense_date: exp.expense_date,
      receipt_url: exp.receipt_url || '',
    });
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    if (editItem) {
      await supabase.from('expenses').update(form).eq('id', editItem.id);
    } else {
      await supabase.from('expenses').insert({ ...form, created_by: user?.id });
    }
    setSaving(false);
    setShowForm(false);
    fetchExpenses();
  }

  async function handleDelete(id: string) {
    if (!window.confirm(t('common.deleteConfirm'))) return;
    await supabase.from('expenses').delete().eq('id', id);
    fetchExpenses();
  }

  const filtered = expenses.filter((e) => {
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase());
    const matchCat = catFilter === 'all' || e.category === catFilter;
    return matchSearch && matchCat;
  });

  const totalExpenses = filtered.reduce((sum, e) => sum + Number(e.amount), 0);

  const catColors: Record<string, string> = {
    materials: 'bg-blue-50 text-blue-700',
    labor: 'bg-teal-50 text-teal-700',
    utilities: 'bg-amber-50 text-amber-700',
    rent: 'bg-orange-50 text-orange-700',
    marketing: 'bg-cyan-50 text-cyan-700',
    software: 'bg-violet-50 text-violet-700',
    maintenance: 'bg-gray-50 text-gray-700',
    other: 'bg-slate-50 text-slate-700',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">{t('accounting.expenses')}</h1>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" />{t('accounting.addExpense')}</button>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-rose-50 rounded-xl flex items-center justify-center">
            <Receipt className="w-5 h-5 text-rose-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">{t('accounting.totalExpenses')}</p>
            <p className="text-2xl font-bold text-gray-900">{formatPrice(totalExpenses)}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('common.search')} className="input ps-9" />
          </div>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="input w-auto min-w-[140px]">
            <option value="all">{t('common.all')}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`accounting.${c}`)}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="table-header">{t('accounting.expenseTitle')}</th>
                <th className="table-header">{t('common.amount')}</th>
                <th className="table-header">{t('common.category')}</th>
                <th className="table-header">{t('accounting.expenseDate')}</th>
                <th className="table-header">{t('common.description')}</th>
                <th className="table-header">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={6} className="table-cell text-center text-gray-500">{t('common.loading')}</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="table-cell text-center text-gray-500">{t('common.noData')}</td></tr>
              ) : (
                filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="table-cell font-medium text-gray-900">{exp.title}</td>
                    <td className="table-cell font-medium text-rose-600">{formatPrice(exp.amount)}</td>
                    <td className="table-cell">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${catColors[exp.category] || catColors.other}`}>
                        {t(`accounting.${exp.category}`)}
                      </span>
                    </td>
                    <td className="table-cell text-gray-500">{exp.expense_date}</td>
                    <td className="table-cell text-gray-500 max-w-[200px] truncate">{exp.description || '-'}</td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(exp)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(exp.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-gray-500 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editItem ? t('accounting.editExpense') : t('accounting.addExpense')}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">{t('accounting.expenseTitle')} *</label>
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('common.amount')} *</label>
              <input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} className="input" required />
            </div>
            <div>
              <label className="label">{t('common.category')} *</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input">
                {CATEGORIES.map((c) => <option key={c} value={c}>{t(`accounting.${c}`)}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">{t('accounting.expenseDate')}</label>
            <input type="date" value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">{t('common.description')}</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" rows={2} />
          </div>
          <div>
            <label className="label">{t('accounting.receipt')}</label>
            <input type="text" value={form.receipt_url} onChange={(e) => setForm({ ...form, receipt_url: e.target.value })} className="input" />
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
