import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Search, Pencil, Trash2, Building2, UserCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Modal from '../../components/ui/Modal';
import type { Customer } from '../../types';

const emptyForm = {
  full_name: '',
  email: '',
  phone: '',
  company: '',
  address: '',
  city: '',
  country: '',
  customer_type: 'individual' as 'individual' | 'business',
  notes: '',
};

export default function CustomerList() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Customer | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchCustomers(); }, []);

  async function fetchCustomers() {
    setLoading(true);
    const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false });
    setCustomers(data || []);
    setLoading(false);
  }

  function openCreate() {
    setEditItem(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEdit(c: Customer) {
    setEditItem(c);
    setForm({
      full_name: c.full_name,
      email: c.email || '',
      phone: c.phone || '',
      company: c.company || '',
      address: c.address || '',
      city: c.city || '',
      country: c.country || '',
      customer_type: c.customer_type,
      notes: c.notes || '',
    });
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    if (editItem) {
      await supabase.from('customers').update({ ...form, updated_at: new Date().toISOString() }).eq('id', editItem.id);
    } else {
      await supabase.from('customers').insert(form);
    }
    setSaving(false);
    setShowForm(false);
    fetchCustomers();
  }

  async function handleDelete(id: string) {
    if (!window.confirm(t('customers.deleteConfirm'))) return;
    await supabase.from('customers').delete().eq('id', id);
    fetchCustomers();
  }

  const filtered = customers.filter((c) => {
    const matchesSearch = c.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.company || '').toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'all' || c.customer_type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">{t('customers.title')}</h1>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" />
          {t('customers.addCustomer')}
        </button>
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.search')}
              className="input ps-9"
            />
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input w-auto min-w-[140px]">
            <option value="all">{t('common.all')}</option>
            <option value="individual">{t('customers.individual')}</option>
            <option value="business">{t('customers.business')}</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="table-header">{t('customers.fullName')}</th>
                <th className="table-header">{t('customers.company')}</th>
                <th className="table-header">{t('common.email')}</th>
                <th className="table-header">{t('common.phone')}</th>
                <th className="table-header">{t('customers.city')}</th>
                <th className="table-header">{t('customers.customerType')}</th>
                <th className="table-header">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={7} className="table-cell text-center text-gray-500">{t('common.loading')}</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="table-cell text-center text-gray-500">{t('common.noData')}</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="table-cell">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${c.customer_type === 'business' ? 'bg-blue-50 text-blue-600' : 'bg-teal-50 text-teal-600'}`}>
                          {c.customer_type === 'business' ? <Building2 className="w-4 h-4" /> : <UserCircle className="w-4 h-4" />}
                        </div>
                        <p className="font-medium text-gray-900">{c.full_name}</p>
                      </div>
                    </td>
                    <td className="table-cell">{c.company || '-'}</td>
                    <td className="table-cell">{c.email || '-'}</td>
                    <td className="table-cell">{c.phone || '-'}</td>
                    <td className="table-cell">{c.city || '-'}</td>
                    <td className="table-cell">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${c.customer_type === 'business' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
                        {t(`customers.${c.customer_type}`)}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-gray-500 hover:text-rose-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editItem ? t('customers.editCustomer') : t('customers.addCustomer')} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">{t('customers.fullName')} *</label>
              <input type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="label">{t('customers.customerType')}</label>
              <select value={form.customer_type} onChange={(e) => setForm({ ...form, customer_type: e.target.value as any })} className="input">
                <option value="individual">{t('customers.individual')}</option>
                <option value="business">{t('customers.business')}</option>
              </select>
            </div>
            <div>
              <label className="label">{t('common.email')}</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">{t('common.phone')}</label>
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">{t('customers.company')}</label>
              <input type="text" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">{t('customers.city')}</label>
              <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">{t('customers.country')}</label>
              <input type="text" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label">{t('common.address')}</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" />
            </div>
          </div>
          <div>
            <label className="label">{t('common.notes')}</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={3} />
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
