import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Calendar, Printer, FileDown, User, Send, Check, RotateCcw, Image } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatPrice } from '../../lib/currency';
import { printDocument } from '../../lib/printDocument';
import { useAuthStore } from '../../store/authStore';
import { getStatusKey, getDesignTypeKey, getPriorityKey, getPaymentStatusKey, getSourceKey } from '../../lib/helpers';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { format } from 'date-fns';
import type { Order, Profile, DesignRevision, OrderStatus } from '../../types';

const STATUS_FLOW: Record<string, OrderStatus[]> = {
  submitted: ['review', 'cancelled'],
  review: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['approval_pending'],
  approval_pending: ['delivered', 'revision_requested'],
  revision_requested: ['in_progress'],
  delivered: ['archived'],
  archived: [],
  cancelled: [],
};

export default function OrderDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [revisions, setRevisions] = useState<DesignRevision[]>([]);
  const [designers, setDesigners] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisionUrl, setRevisionUrl] = useState('');
  const [submittingRevision, setSubmittingRevision] = useState(false);

  useEffect(() => {
    if (id) fetchOrder(id);
  }, [id]);

  async function fetchOrder(orderId: string) {
    setLoading(true);
    const [orderRes, revisionsRes, designersRes] = await Promise.all([
      supabase
        .from('orders')
        .select('*, customers(full_name, email, phone, address, city, company), profiles!orders_assigned_to_fkey(full_name)')
        .eq('id', orderId)
        .maybeSingle(),
      supabase
        .from('design_revisions')
        .select('*, profiles(full_name)')
        .eq('order_id', orderId)
        .order('revision_number', { ascending: false }),
      supabase
        .from('profiles')
        .select('*')
        .eq('role', 'designer'),
    ]);
    setOrder(orderRes.data);
    setRevisions(revisionsRes.data || []);
    setDesigners(designersRes.data || []);
    setLoading(false);
  }

  async function updateStatus(status: OrderStatus) {
    if (!order) return;
    await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', order.id);
    fetchOrder(order.id);
  }

  async function assignDesigner(designerId: string) {
    if (!order) return;
    await supabase.from('orders').update({
      assigned_to: designerId || null,
      status: designerId ? 'assigned' : order.status,
      updated_at: new Date().toISOString(),
    }).eq('id', order.id);
    fetchOrder(order.id);
  }

  async function submitRevision() {
    if (!order || !revisionUrl.trim()) return;
    setSubmittingRevision(true);
    const nextNumber = revisions.length > 0 ? Math.max(...revisions.map((r) => r.revision_number)) + 1 : 1;
    await supabase.from('design_revisions').insert({
      order_id: order.id,
      revision_number: nextNumber,
      preview_url: revisionUrl,
      status: 'submitted',
      submitted_by: user?.id,
    });
    await supabase.from('orders').update({
      status: 'approval_pending',
      revision_count: nextNumber,
      updated_at: new Date().toISOString(),
    }).eq('id', order.id);
    setSubmittingRevision(false);
    setShowRevisionModal(false);
    setRevisionUrl('');
    fetchOrder(order.id);
  }

  async function approveRevision(revisionId: string) {
    if (!order) return;
    await supabase.from('design_revisions').update({
      status: 'approved',
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq('id', revisionId);
    await supabase.from('orders').update({
      status: 'delivered',
      updated_at: new Date().toISOString(),
    }).eq('id', order.id);
    fetchOrder(order.id);
  }

  async function requestRevisionChange(revisionId: string) {
    if (!order) return;
    const feedback = window.prompt(t('orders.revisionFeedback'));
    if (feedback === null) return;
    await supabase.from('design_revisions').update({
      status: 'revision_requested',
      feedback,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq('id', revisionId);
    await supabase.from('orders').update({
      status: 'revision_requested',
      updated_at: new Date().toISOString(),
    }).eq('id', order.id);
    fetchOrder(order.id);
  }

  function getDocLabels() {
    return {
      title: '',
      number: t('orders.orderNumber'),
      date: t('common.date'),
      customer: t('orders.customer'),
      designType: t('orders.designType'),
      subtotal: t('orders.subtotal'),
      discount: t('orders.discount'),
      tax: t('orders.tax'),
      totalAmount: t('orders.totalAmount'),
      notes: t('common.notes'),
      thankYou: t('orders.thankYou'),
    };
  }

  function handlePrintFacture() {
    if (!order) return;
    const cust = (order as any).customers || { full_name: '-' };
    printDocument({
      type: 'facture',
      number: order.order_number,
      date: format(new Date(order.created_at), 'yyyy-MM-dd'),
      customer: cust,
      designType: t(getDesignTypeKey(order.design_type)),
      totalAmount: Number(order.total_amount),
      discount: Number(order.discount),
      tax: Number(order.tax),
      notes: order.notes,
      labels: { ...getDocLabels(), title: t('orders.facture') },
      isRtl: i18n.language === 'ar',
    });
  }

  function handlePrintDevis() {
    if (!order) return;
    const cust = (order as any).customers || { full_name: '-' };
    printDocument({
      type: 'devis',
      number: `DEV-${order.order_number.replace('ORD-', '')}`,
      date: format(new Date(), 'yyyy-MM-dd'),
      customer: cust,
      designType: t(getDesignTypeKey(order.design_type)),
      totalAmount: Number(order.total_amount),
      discount: Number(order.discount),
      tax: Number(order.tax),
      notes: order.notes,
      labels: { ...getDocLabels(), title: t('orders.devis') },
      isRtl: i18n.language === 'ar',
    });
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">{t('common.loading')}</div>;
  if (!order) return <div className="flex items-center justify-center h-64 text-gray-500">{t('common.noData')}</div>;

  const cust = (order as any).customers;
  const assignedDesigner = (order as any).profiles;
  const nextStatuses = STATUS_FLOW[order.status] || [];
  const isDesigner = profile?.role === 'designer';
  const isAdminOrSales = profile?.role === 'admin' || profile?.role === 'sales';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-4 flex-1">
          <button onClick={() => navigate('/orders')} className="p-2 rounded-lg hover:bg-gray-100">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900">{order.order_number}</h1>
              <StatusBadge status={order.status} label={t(getStatusKey(order.status))} type="order" />
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700">
                {t(getDesignTypeKey(order.design_type))}
              </span>
              <StatusBadge status={order.priority} label={t(getPriorityKey(order.priority))} type="priority" />
            </div>
            <p className="text-sm text-gray-500 mt-0.5">{t('orders.orderDetails')}</p>
          </div>
        </div>
        <div className="flex gap-2 ms-auto">
          <button onClick={handlePrintDevis} className="btn-secondary">
            <FileDown className="w-4 h-4" />
            {t('orders.devis')}
          </button>
          <button onClick={handlePrintFacture} className="btn-primary">
            <Printer className="w-4 h-4" />
            {t('orders.facture')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">{t('orders.orderInfo')}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-sm">
              <div>
                <p className="text-gray-500">{t('orders.amount')}</p>
                <p className="font-medium text-gray-900 mt-0.5">
                  {formatPrice(Number(order.total_amount) + Number(order.discount) - Number(order.tax))}
                </p>
              </div>
              <div>
                <p className="text-gray-500">{t('orders.discount')}</p>
                <p className="font-medium text-gray-900 mt-0.5">-{formatPrice(order.discount)}</p>
              </div>
              <div>
                <p className="text-gray-500">{t('orders.tax')}</p>
                <p className="font-medium text-gray-900 mt-0.5">{formatPrice(order.tax)}</p>
              </div>
              <div>
                <p className="text-gray-500">{t('orders.totalAmount')}</p>
                <p className="font-bold text-gray-900 mt-0.5 text-base">{formatPrice(order.total_amount)}</p>
              </div>
              <div>
                <p className="text-gray-500">{t('orders.payment')}</p>
                <div className="mt-1">
                  <StatusBadge status={order.payment_status} label={t(getPaymentStatusKey(order.payment_status))} type="payment" />
                </div>
              </div>
              <div>
                <p className="text-gray-500">{t('orders.source')}</p>
                <p className="font-medium text-gray-900 mt-0.5">{t(getSourceKey(order.source))}</p>
              </div>
              <div>
                <p className="text-gray-500">{t('orders.deadline')}</p>
                <p className="font-medium text-gray-900 mt-0.5">
                  {order.deadline ? format(new Date(order.deadline), 'MMM dd, yyyy') : '-'}
                </p>
              </div>
              <div>
                <p className="text-gray-500">{t('orders.assignedTo')}</p>
                <p className="font-medium text-gray-900 mt-0.5">{assignedDesigner?.full_name || '-'}</p>
              </div>
              <div>
                <p className="text-gray-500">{t('common.date')}</p>
                <p className="font-medium text-gray-900 mt-0.5">{format(new Date(order.created_at), 'MMM dd, yyyy HH:mm')}</p>
              </div>
            </div>
            {order.design_notes && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-500 mb-1">{t('orders.designNotes')}</p>
                <p className="text-sm text-gray-700">{order.design_notes}</p>
              </div>
            )}
            {order.notes && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-500 mb-1">{t('common.notes')}</p>
                <p className="text-sm text-gray-700">{order.notes}</p>
              </div>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">{t('orders.revisions')}</h2>
              {isDesigner && (order.status === 'in_progress' || order.status === 'revision_requested') && (
                <button onClick={() => setShowRevisionModal(true)} className="btn-primary text-sm py-2">
                  <Send className="w-4 h-4" />
                  {t('orders.submitRevision')}
                </button>
              )}
            </div>
            {revisions.length === 0 ? (
              <p className="text-sm text-gray-500">{t('common.noData')}</p>
            ) : (
              <div className="space-y-3">
                {revisions.map((rev) => (
                  <div key={rev.id} className="border border-gray-100 rounded-lg p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-teal-50 rounded-lg flex items-center justify-center">
                          <Image className="w-4 h-4 text-teal-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {t('orders.revision')} #{rev.revision_number}
                          </p>
                          <p className="text-xs text-gray-500">
                            {rev.profiles?.full_name || '-'} &middot; {format(new Date(rev.created_at), 'MMM dd, yyyy HH:mm')}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={rev.status} label={rev.status} type="revision" />
                    </div>
                    {rev.preview_url && (
                      <a href={rev.preview_url} target="_blank" rel="noreferrer" className="text-sm text-teal-600 hover:underline mt-2 block break-all">
                        {rev.preview_url}
                      </a>
                    )}
                    {rev.feedback && (
                      <div className="mt-2 p-2 bg-amber-50 rounded-md text-sm text-amber-800">
                        {rev.feedback}
                      </div>
                    )}
                    {isAdminOrSales && rev.status === 'submitted' && (
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => approveRevision(rev.id)} className="btn-primary text-xs py-1.5 px-3">
                          <Check className="w-3.5 h-3.5" />
                          {t('orders.approve')}
                        </button>
                        <button onClick={() => requestRevisionChange(rev.id)} className="btn-secondary text-xs py-1.5 px-3">
                          <RotateCcw className="w-3.5 h-3.5" />
                          {t('orders.requestRevision')}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {nextStatuses.length > 0 && (
            <div className="card p-5 space-y-3">
              <h2 className="text-base font-semibold text-gray-900">{t('orders.changeStatus')}</h2>
              <div className="flex flex-col gap-2">
                {nextStatuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStatus(s)}
                    className={`text-sm py-2 px-3 rounded-lg font-medium transition-colors text-start ${
                      s === 'cancelled'
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'bg-teal-50 text-teal-700 hover:bg-teal-100'
                    }`}
                  >
                    {t(getStatusKey(s))}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="card p-5 space-y-3">
            <h2 className="text-base font-semibold text-gray-900">{t('orders.assignDesigner')}</h2>
            <select
              value={order.assigned_to || ''}
              onChange={(e) => assignDesigner(e.target.value)}
              className="input"
            >
              <option value="">{t('orders.selectDesigner')}</option>
              {designers.map((d) => (
                <option key={d.id} value={d.id}>{d.full_name}</option>
              ))}
            </select>
          </div>

          <div className="card p-5 space-y-3">
            <h2 className="text-base font-semibold text-gray-900">{t('orders.customer')}</h2>
            {cust ? (
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-teal-50 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-teal-600" />
                  </div>
                  <p className="font-medium text-gray-900">{cust.full_name}</p>
                </div>
                {cust.company && <p className="text-gray-500">{cust.company}</p>}
                {cust.email && <p className="text-gray-500">{cust.email}</p>}
                {cust.phone && <p className="text-gray-500">{cust.phone}</p>}
                {cust.city && <p className="text-gray-500">{cust.city}</p>}
                {cust.address && <p className="text-gray-500">{cust.address}</p>}
              </div>
            ) : <p className="text-sm text-gray-500">-</p>}
          </div>

          <div className="card p-5 space-y-2">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-4 h-4" />{t('orders.timeline')}
            </h2>
            <div className="text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">{t('common.created')}</span>
                <span>{format(new Date(order.created_at), 'MMM dd, yyyy')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">{t('common.updated')}</span>
                <span>{format(new Date(order.updated_at), 'MMM dd, yyyy')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">{t('orders.source')}</span>
                <span>{t(getSourceKey(order.source))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">{t('orders.revisionCount')}</span>
                <span>{order.revision_count}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal isOpen={showRevisionModal} onClose={() => setShowRevisionModal(false)} title={t('orders.submitRevision')}>
        <div className="space-y-4">
          <div>
            <label className="label">{t('orders.previewUrl')} *</label>
            <input
              type="url"
              value={revisionUrl}
              onChange={(e) => setRevisionUrl(e.target.value)}
              className="input"
              placeholder="https://..."
              required
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowRevisionModal(false)} className="btn-secondary">{t('common.cancel')}</button>
            <button
              onClick={submitRevision}
              disabled={submittingRevision || !revisionUrl.trim()}
              className="btn-primary"
            >
              <Send className="w-4 h-4" />
              {t('orders.submit')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
