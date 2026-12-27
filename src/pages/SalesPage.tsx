import {
  Loader2,
  Receipt,
} from "lucide-react";
import { usePos } from "./posContext";

export default function SalesPage() {
  const { formatThaiDateTime, loadingReceiptId, lowStockCount, money, openReceipt, paymentLabel, sales, todayRevenue, todaySales, totalProfit } = usePos();
  return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">ยอดขายวันนี้</p>
                <p className="mt-1 text-2xl font-extrabold text-brand-600">
                  {money(todayRevenue)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">จำนวนบิลวันนี้</p>
                <p className="mt-1 text-2xl font-extrabold text-navy-900">
                  {todaySales.length} บิล
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">กำไรขั้นต้นสะสม</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-600">
                  {money(totalProfit)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">สินค้าใกล้หมด/หมด</p>
                <p className="mt-1 text-2xl font-extrabold text-amber-600">
                  {lowStockCount} รายการ
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-base font-extrabold text-navy-900">
                  ประวัติใบเสร็จล่าสุด
                </h2>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">เลขที่ใบเสร็จ</th>
                    <th className="px-4 py-3">วันเวลา</th>
                    <th className="px-4 py-3">ช่องทางชำระ</th>
                    <th className="px-4 py-3 text-right">ส่วนลด</th>
                    <th className="px-4 py-3 text-right">ยอดสุทธิ</th>
                    <th className="px-5 py-3 text-right">ใบเสร็จ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sales.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        ยังไม่มีรายการขาย
                      </td>
                    </tr>
                  ) : (
                    sales.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs font-bold text-navy-900">
                          {s.receipt_no}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatThaiDateTime(s.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                            {paymentLabel(s.payment_method)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500">
                          {s.discount > 0 ? `-${money(s.discount)}` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-700">
                          {money(s.total)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            disabled={loadingReceiptId === s.id}
                            onClick={() => openReceipt(s)}
                            className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 hover:bg-brand-100"
                          >
                            {loadingReceiptId === s.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Receipt size={12} />
                            )}
                            ดูใบเสร็จ
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
  );
}
