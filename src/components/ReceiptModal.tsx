import {
  Printer,
} from "lucide-react";
import { usePos } from "../pages/posContext";

export default function ReceiptModal() {
  const { activeReceipt, formatThaiDateTime, money, paymentLabel, setActiveReceipt, site } = usePos();
  if (!activeReceipt) return null;
  return (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4 backdrop-blur-xs print:static print:bg-white print:p-0"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveReceipt(null);
          }}
        >
          <div className="animate-pop w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl print:max-w-none print:rounded-none print:border-0 print:shadow-none">
            <div className="text-center border-b border-dashed border-slate-300 pb-4">
              <h3 className="text-lg font-extrabold text-navy-900">
                {site.site_name}
              </h3>
              <p className="font-mono text-[11px] text-slate-500">
                {site.subdomain}.odoo-app.local
              </p>
              <p className="mt-2 font-mono text-xs font-semibold text-brand-700">
                {activeReceipt.receipt_no}
              </p>
              <p className="text-[11px] text-slate-400">
                {formatThaiDateTime(activeReceipt.created_at)}
              </p>
            </div>

            <ul className="my-4 space-y-2 border-b border-dashed border-slate-300 pb-4 text-sm">
              {(activeReceipt.items ?? []).map((item, idx) => (
                <li key={item.id ?? idx} className="flex justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy-900">
                      {item.product_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {money(item.unit_price)} × {item.qty}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-navy-900">
                    {money(item.line_total)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>รวม</span>
                <span>{money(activeReceipt.subtotal)}</span>
              </div>
              {activeReceipt.discount > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>ส่วนลด</span>
                  <span>-{money(activeReceipt.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-navy-900 pt-1">
                <span>ยอดสุทธิ</span>
                <span className="text-brand-600">{money(activeReceipt.total)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 pt-1">
                <span>ชำระด้วย</span>
                <span>{paymentLabel(activeReceipt.payment_method)}</span>
              </div>
              {activeReceipt.payment_method === "cash" &&
                activeReceipt.cash_received !== null && (
                  <>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>รับเงินสด</span>
                      <span>{money(activeReceipt.cash_received)}</span>
                    </div>
                    <div className="flex justify-between text-xs font-bold text-emerald-700">
                      <span>เงินทอน</span>
                      <span>{money(activeReceipt.change_amount ?? 0)}</span>
                    </div>
                  </>
                )}
            </div>

            <p className="mt-5 text-center text-xs text-slate-400">
              ขอบคุณที่ใช้บริการครับ 🙏
            </p>

            <div className="mt-5 flex gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 py-2.5 text-sm font-bold text-brand-700 hover:bg-brand-100"
              >
                <Printer size={16} />
                พิมพ์ใบเสร็จ
              </button>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="flex-1 rounded-xl bg-navy-900 py-2.5 text-sm font-bold text-white hover:bg-navy-950"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
  );
}
