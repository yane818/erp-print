import { formatPrice } from './currency';

interface PrintData {
  type: 'facture' | 'devis';
  number: string;
  date: string;
  customer: {
    full_name: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    company?: string | null;
  };
  designType: string;
  totalAmount: number;
  discount: number;
  tax: number;
  notes?: string | null;
  labels: {
    title: string;
    number: string;
    date: string;
    customer: string;
    designType: string;
    subtotal: string;
    discount: string;
    tax: string;
    totalAmount: string;
    notes: string;
    thankYou: string;
  };
  isRtl: boolean;
}

export function printDocument(data: PrintData) {
  const dir = data.isRtl ? 'rtl' : 'ltr';
  const alignEnd = data.isRtl ? 'left' : 'right';

  const subtotal = data.totalAmount;
  const afterDiscount = subtotal - data.discount;
  const taxAmount = afterDiscount * (data.tax / 100);
  const grandTotal = afterDiscount + taxAmount;

  const headerColor = data.type === 'facture' ? '#0d9488' : '#0891b2';
  const typeLabel = data.type === 'facture' ? 'FACTURE' : 'DEVIS';

  const html = `
<!DOCTYPE html>
<html dir="${dir}" lang="${data.isRtl ? 'ar' : 'fr'}">
<head>
  <meta charset="UTF-8">
  <title>${data.labels.title} - ${data.number}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap');
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Inter','Noto Sans Arabic',system-ui,sans-serif; color:#1f2937; background:#fff; font-size:14px; direction:${dir}; }
    @media print {
      body { padding:0; }
      .no-print { display:none !important; }
    }
  </style>
</head>
<body style="padding:40px">
  <div style="max-width:800px;margin:0 auto">
    <div class="no-print" style="text-align:center;margin-bottom:24px">
      <button onclick="window.print()" style="background:${headerColor};color:#fff;border:none;padding:10px 32px;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;letter-spacing:0.3px">
        ${data.isRtl ? '\u0637\u0628\u0627\u0639\u0629' : 'Imprimer'}
      </button>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:40px">
      <div>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
          <div style="width:42px;height:42px;background:${headerColor};border-radius:10px;display:flex;align-items:center;justify-content:center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>
          </div>
          <span style="font-size:22px;font-weight:700;color:#0f172a">Allone</span>
        </div>
        <p style="color:#6b7280;font-size:12px;margin-${data.isRtl ? 'right' : 'left'}:52px">Graphic Design Studio</p>
      </div>
      <div style="text-align:${alignEnd}">
        <div style="display:inline-block;background:${headerColor};color:#fff;padding:6px 18px;border-radius:6px;font-size:13px;font-weight:700;letter-spacing:1.5px;margin-bottom:10px">${typeLabel}</div>
        <p style="font-size:13px;color:#374151;margin-top:4px"><strong>${data.labels.number}:</strong> ${data.number}</p>
        <p style="font-size:13px;color:#374151;margin-top:2px"><strong>${data.labels.date}:</strong> ${data.date}</p>
      </div>
    </div>

    <div style="display:flex;gap:24px;margin-bottom:32px">
      <div style="flex:1;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:20px">
        <p style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:600;margin-bottom:10px;letter-spacing:0.5px">${data.labels.customer}</p>
        <p style="font-weight:600;font-size:16px;color:#0f172a">${data.customer.full_name}</p>
        ${data.customer.company ? `<p style="color:#475569;font-size:13px;margin-top:3px">${data.customer.company}</p>` : ''}
        ${data.customer.email ? `<p style="color:#475569;font-size:13px;margin-top:3px">${data.customer.email}</p>` : ''}
        ${data.customer.phone ? `<p style="color:#475569;font-size:13px;margin-top:3px">${data.customer.phone}</p>` : ''}
        ${data.customer.address ? `<p style="color:#475569;font-size:13px;margin-top:3px">${data.customer.address}</p>` : ''}
      </div>
    </div>

    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:32px">
      <div style="background:${headerColor};padding:12px 20px">
        <p style="color:#fff;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;font-weight:600">${data.labels.designType}</p>
      </div>
      <div style="padding:20px">
        <p style="font-size:16px;font-weight:600;color:#0f172a">${data.designType}</p>
        ${data.notes ? `<p style="color:#475569;font-size:13px;margin-top:10px;line-height:1.7;white-space:pre-wrap">${data.notes}</p>` : ''}
      </div>
    </div>

    <div style="display:flex;justify-content:flex-end;margin-bottom:40px">
      <div style="width:320px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:20px">
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px;color:#6b7280">
          <span>${data.labels.subtotal}</span>
          <span style="color:#1f2937;font-weight:500">${formatPrice(subtotal)}</span>
        </div>
        ${data.discount > 0 ? `
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px;color:#6b7280">
          <span>${data.labels.discount}</span>
          <span style="color:#dc2626;font-weight:500">-${formatPrice(data.discount)}</span>
        </div>` : ''}
        ${data.tax > 0 ? `
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px;color:#6b7280">
          <span>${data.labels.tax} (${data.tax}%)</span>
          <span style="color:#1f2937;font-weight:500">${formatPrice(taxAmount)}</span>
        </div>` : ''}
        <div style="display:flex;justify-content:space-between;padding:14px 0 4px;font-size:18px;font-weight:700;border-top:2px solid ${headerColor};margin-top:8px;color:#0f172a">
          <span>${data.labels.totalAmount}</span>
          <span>${formatPrice(grandTotal)}</span>
        </div>
      </div>
    </div>

    <div style="text-align:center;padding-top:28px;border-top:1px solid #e5e7eb">
      <p style="color:#9ca3af;font-size:13px;font-weight:500">${data.labels.thankYou}</p>
      <p style="color:#d1d5db;font-size:11px;margin-top:6px">Allone ERP</p>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}
