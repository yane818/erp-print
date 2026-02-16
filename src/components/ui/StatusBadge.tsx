const colorMap: Record<string, Record<string, string>> = {
  order: {
    submitted: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    review: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    assigned: 'bg-cyan-50 text-cyan-700 ring-cyan-600/20',
    in_progress: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    approval_pending: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    revision_requested: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    archived: 'bg-gray-50 text-gray-700 ring-gray-600/20',
    cancelled: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
  priority: {
    low: 'bg-gray-50 text-gray-700 ring-gray-600/20',
    medium: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    high: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    urgent: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
  payment: {
    unpaid: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    partial: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  },
  revision: {
    pending: 'bg-gray-50 text-gray-700 ring-gray-600/20',
    submitted: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    approved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    revision_requested: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
};

interface StatusBadgeProps {
  status: string;
  label: string;
  type?: 'order' | 'priority' | 'payment' | 'revision';
}

export default function StatusBadge({ status, label, type = 'order' }: StatusBadgeProps) {
  const classes = colorMap[type]?.[status] || 'bg-gray-50 text-gray-700 ring-gray-600/20';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${classes}`}
    >
      {label}
    </span>
  );
}
