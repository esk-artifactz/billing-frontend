import { useState, useEffect } from 'react';

const B = {
  brown:      '#3d2008',
  gold:       '#d4a017',
  goldLight:  '#f5c842',
  goldDark:   '#b8860b',
  text:       '#7a4e08',
  textLight:  '#a07020',
  goldBorder: '1px solid #d4a017',
  goldGrad:   'linear-gradient(135deg, #b8860b, #d4a017, #f5c842, #d4a017, #b8860b)',
  bgGrad:     'linear-gradient(135deg, #2d1a0e 0%, #4a2c0a 50%, #3d2008 100%)',
  pageGrad:   'linear-gradient(160deg, #fdf6e3 0%, #f5ead0 60%, #ede0c4 100%)',
};

const fmt = (n) => parseFloat(n || 0).toFixed(2);

function ReceiptModal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className={`rounded-2xl shadow-2xl flex flex-col max-h-[95vh] overflow-hidden ${wide ? 'w-full max-w-2xl' : 'w-full max-w-md'}`}
        style={{ background: B.pageGrad, border: B.goldBorder }}>
        <div className="h-1.5 w-full flex-shrink-0" style={{ background: B.goldGrad }} />
        <div className="flex items-center justify-between px-5 py-3 flex-shrink-0"
          style={{ background: B.bgGrad, borderBottom: B.goldBorder }}>
          <h2 className="font-bold text-base tracking-wide" style={{ color: B.goldLight, fontFamily: 'Georgia, serif' }}>{title}</h2>
          <button onClick={onClose} className="text-2xl leading-none font-light transition-opacity hover:opacity-70"
            style={{ color: B.goldLight }}>&times;</button>
        </div>
        <div className="overflow-y-auto flex-1 px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

/**
 * Printable receipt modal.
 * Props: sale (object), items (array of sale_items), onClose
 * Prints only the #receipt-print region on 80 mm thermal paper (see printReceiptElement).
 */
// Thermal receipt paper: 3" / 80 mm roll, ~72 mm printable
const PAPER_MM   = 80;
const CONTENT_MM = 72;

/**
 * Print only the receipt on 80 mm roll paper.
 * The receipt is copied into a top-level #receipt-print-root (everything else is
 * display:none while printing, so the page is not as tall as the whole app) and the
 * page size is set to 80 mm wide × exactly the receipt's height — no A4 / long blank paper.
 */
function printReceiptElement(el) {
  if (!el) { window.print(); return; }
  document.getElementById('receipt-print-root')?.remove();
  document.getElementById('receipt-page-style')?.remove();
  const root = document.createElement('div');
  root.id = 'receipt-print-root';
  root.innerHTML = el.innerHTML;
  document.body.appendChild(root);
  // Measure off-screen at the print width to size the page length (96 px per inch → mm)
  root.style.cssText = `display:block;position:absolute;left:-10000px;top:0;width:${CONTENT_MM}mm;`
    + 'font-family:"Courier New",monospace;font-size:11px;line-height:1.3;';
  const heightMm = Math.ceil(root.scrollHeight * 25.4 / 96) + 8;
  root.style.cssText = '';
  const pageStyle = document.createElement('style');
  pageStyle.id = 'receipt-page-style';
  pageStyle.textContent = `@media print { @page { size: ${PAPER_MM}mm ${heightMm}mm; margin: 0; } }`;
  document.head.appendChild(pageStyle);
  document.body.classList.add('printing-receipt');
  const cleanup = () => {
    document.body.classList.remove('printing-receipt');
    root.remove(); pageStyle.remove();
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  setTimeout(() => window.print(), 50);
}

export default function Receipt({ sale, items, onClose, quickKeys = false }) {
  const handlePrint = () => printReceiptElement(document.getElementById('receipt-print'));

  // Billing screen (quickKeys): Enter = close for next customer, P = print,
  // optional auto-print of every bill (for when a receipt printer is connected)
  const [autoPrint, setAutoPrint] = useState(() => localStorage.getItem('billingAutoPrint') === '1');
  useEffect(() => {
    if (quickKeys && autoPrint) handlePrint();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!quickKeys) return;
    const onKey = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); onClose(); }
      else if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); handlePrint(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickKeys, onClose]);
  const toggleAutoPrint = (v) => { setAutoPrint(v); localStorage.setItem('billingAutoPrint', v ? '1' : '0'); };

  return (
    <ReceiptModal title="Receipt" onClose={onClose}>
      <div id="receipt-print" className="receipt-bold font-mono text-sm">
        <div className="flex items-center gap-3 mb-3">
          <img src="/logo.jpg" alt="Crown Tea Hub"
            style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${B.gold}`, flexShrink: 0 }} />
          <div className="flex-1 text-center">
            <p className="font-extrabold text-base tracking-widest uppercase" style={{ color: B.text, fontFamily: 'Georgia, serif' }}>Crown Tea Hub</p>
            <p className="text-xs" style={{ color: B.textLight }}>Bakery &amp; Café</p>
            <p className="text-xs" style={{ color: '#888' }}>Refresh · Relax · Repeat</p>
          </div>
        </div>
        <div className="h-px my-2" style={{ background: `linear-gradient(90deg, transparent, ${B.gold}, transparent)` }} />
        <div className="text-center mb-3 text-xs space-y-0.5" style={{ color: '#555' }}>
          <p className="font-semibold">Invoice: {sale.invoice_number}</p>
          <p>{new Date(sale.sale_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
          <p>Cashier: {sale.cashier_username}</p>
          {sale.customer_name && (
            <p className="font-semibold mt-1" style={{ color: B.text }}>
              Customer: {sale.customer_name}
              {sale.customer_mobile ? ` · ${sale.customer_mobile}` : ''}
            </p>
          )}
        </div>
        <hr className="border-dashed my-2" style={{ borderColor: B.goldDark }} />
        <table className="receipt-items w-full text-xs mb-3">
          <thead>
            <tr className="border-b border-dashed" style={{ borderColor: B.goldDark }}>
              <th className="text-left pb-1">Item</th>
              <th className="text-right pb-1">Qty</th>
              <th className="text-right pb-1">Rate</th>
              <th className="text-right pb-1">Amt</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i}>
                <td className="py-1 pr-2 max-w-[120px] truncate">
                  {/* Screen: full name · Print: first 10 characters */}
                  <span className="rc-full">{item.product_name}</span>
                  <span className="rc-short">{(item.product_name || '').slice(0, 10)}</span>
                </td>
                <td className="py-1 text-right">{parseFloat(item.quantity)}</td>
                <td className="py-1 text-right">₹{fmt(item.unit_price)}</td>
                <td className="py-1 text-right">₹{fmt(item.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr className="border-dashed my-2" style={{ borderColor: B.goldDark }} />
        <div className="space-y-1 text-xs">
          <div className="flex justify-between"><span style={{ color: '#666' }}>Subtotal</span><span>₹{fmt(sale.subtotal)}</span></div>
          {parseFloat(sale.discount_total) > 0 && (
            <div className="flex justify-between text-red-600"><span>Discount</span><span>-₹{fmt(sale.discount_total)}</span></div>
          )}
          {parseFloat(sale.tax_total) > 0 && (
            <div className="flex justify-between text-xs" style={{ color: '#666' }}><span>GST</span><span>₹{fmt(sale.tax_total)}</span></div>
          )}
          {parseFloat(sale.other_charge) > 0 && (
            <div className="flex justify-between text-xs" style={{ color: '#666' }}>
              <span>Other Things{sale.other_description ? ` (${sale.other_description})` : ''}</span><span>₹{fmt(sale.other_charge)}</span>
            </div>
          )}
          {parseFloat(sale.round_off) !== 0 && (
            <div className="flex justify-between text-xs" style={{ color: '#999' }}><span>Round Off</span><span>₹{fmt(sale.round_off)}</span></div>
          )}
        </div>
        <hr className="border-dashed my-2" style={{ borderColor: B.goldDark }} />
        <div className="flex justify-between font-bold text-base" style={{ color: B.text }}>
          <span>Total</span><span>₹{fmt(sale.grand_total)}</span>
        </div>
        {(() => {
          let splits = null;
          try { splits = typeof sale.payment_splits === 'string' ? JSON.parse(sale.payment_splits) : sale.payment_splits; } catch { splits = null; }
          if (splits && Object.keys(splits).length > 0) {
            return (
              <div className="mt-2 text-xs space-y-1">
                <div className="flex justify-between font-semibold"><span>Payment (Split)</span><span>₹{fmt(sale.grand_total)}</span></div>
                {Object.entries(splits).map(([m, amt]) => (
                  <div key={m} className="flex justify-between pl-3" style={{ color: '#555' }}>
                    <span>{m.toUpperCase()}</span><span>₹{fmt(amt)}</span>
                  </div>
                ))}
                {parseFloat(sale.change_amount) > 0 && (
                  <div className="flex justify-between font-semibold"><span>Change</span><span>₹{fmt(sale.change_amount)}</span></div>
                )}
              </div>
            );
          }
          return sale.amount_tendered ? (
            <div className="mt-2 text-xs space-y-1">
              <div className="flex justify-between"><span>Payment ({(sale.payment_method || '').toUpperCase()})</span><span>₹{fmt(sale.amount_tendered)}</span></div>
              <div className="flex justify-between font-semibold"><span>Change</span><span>₹{fmt(sale.change_amount)}</span></div>
            </div>
          ) : null;
        })()}
        <div className="h-px my-3" style={{ background: `linear-gradient(90deg, transparent, ${B.gold}, transparent)` }} />
        <p className="text-center text-xs" style={{ color: B.textLight }}>Made with love, served with Crown</p>
        <p className="text-center text-xs mt-0.5" style={{ color: '#aaa' }}>Thank you for visiting!</p>
      </div>
      <div className="mt-4 flex gap-3 print:hidden">
        <button onClick={handlePrint}
          className="flex-1 font-semibold py-2.5 rounded-xl text-sm transition-all active:scale-95"
          style={{ background: B.goldGrad, color: B.brown }}>
          Print Receipt{quickKeys && <span className="text-xs font-normal opacity-70"> (P)</span>}
        </button>
        <button onClick={onClose}
          className="flex-1 font-semibold py-2.5 rounded-xl text-sm border transition-colors"
          style={{ borderColor: B.gold, color: B.text, background: 'white' }}>
          {quickKeys ? <>Next Bill <span className="text-xs font-normal opacity-70">(Enter)</span></> : 'Close'}
        </button>
      </div>
      {quickKeys && (
        <label className="mt-3 flex items-center gap-2 text-xs cursor-pointer print:hidden" style={{ color: B.textLight }}>
          <input type="checkbox" checked={autoPrint} onChange={e => toggleAutoPrint(e.target.checked)} />
          Auto-print every bill (turn on when the receipt printer is connected)
        </label>
      )}
      {/* Print styles — only the copied receipt prints, sized for 80 mm thermal paper */}
      <style>{`
        #receipt-print-root { display: none; }
        .receipt-items .rc-short { display: none; }
        #receipt-print-root .rc-full { display: none !important; }
        #receipt-print-root .rc-short { display: inline !important; }
        /* All receipt text bold; item lines (name, qty, rate, amount) bold italic — screen and print */
        .receipt-bold, .receipt-bold *, #receipt-print-root, #receipt-print-root * { font-weight: 700 !important; }
        .receipt-items td, .receipt-items th, #receipt-print-root table td, #receipt-print-root table th { font-style: italic !important; }
        @media print {
          body.printing-receipt > *:not(#receipt-print-root) { display: none !important; }
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
          #receipt-print-root {
            display: block !important;
            width: ${CONTENT_MM}mm;
            margin: 0 auto;
            padding: 2mm 0;
            font-family: 'Courier New', monospace;
            font-size: 11px; line-height: 1.3;
            color: #000 !important;
            -webkit-print-color-adjust: exact; print-color-adjust: exact;
          }
          /* Thermal printers are black only — make everything crisp black */
          #receipt-print-root * { color: #000 !important; background: transparent !important; border-color: #000 !important; }
          #receipt-print-root table { width: 100%; border-collapse: collapse; }
          #receipt-print-root td, #receipt-print-root th { padding: 1px 0; font-size: 11px; }
          #receipt-print-root td:first-child { white-space: normal; max-width: none; overflow: visible; }
          #receipt-print-root img { width: 36px !important; height: 36px !important; filter: grayscale(1); }
          #receipt-print-root .text-base { font-size: 13px !important; }
          #receipt-print-root .h-px { height: 0 !important; border-top: 1px dashed #000; }
        }
      `}</style>
    </ReceiptModal>
  );
}
