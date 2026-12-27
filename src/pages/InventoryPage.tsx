import {
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import PressableButton from "../components/PressableButton";
import { usePos } from "./posContext";

export default function InventoryPage() {
  const { confirmDeleteId, filteredInvProducts, handleDeleteProduct, handleQuickRestock, handleSeedSamples, invSearch, money, openAddProduct, openEditProduct, products, seeding, setConfirmDeleteId, setInvSearch } = usePos();
  return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <Search size={17} />
                </span>
                <input
                  type="text"
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="ค้นหาสินค้า / บาร์โค้ด / หมวดหมู่..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {products.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedSamples}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-bold text-brand-700 hover:bg-brand-100"
                  >
                    <Sparkles size={15} />
                    เพิ่มสินค้าตัวอย่าง
                  </button>
                )}
                <PressableButton
                  type="button"
                  onClick={openAddProduct}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700"
                >
                  <Plus size={16} />
                  เพิ่มสินค้าใหม่
                </PressableButton>
              </div>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">สินค้า</th>
                    <th className="px-4 py-3.5">หมวดหมู่</th>
                    <th className="px-4 py-3.5 text-right">ราคาขาย</th>
                    <th className="px-4 py-3.5 text-right">ต้นทุน</th>
                    <th className="px-4 py-3.5 text-right">คงเหลือ</th>
                    <th className="px-5 py-3.5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        ไม่พบสินค้า
                      </td>
                    </tr>
                  ) : (
                    filteredInvProducts.map((p) => {
                      const low = p.stock <= p.low_stock_threshold;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              {p.image_url ? (
                                <img
                                  src={p.image_url}
                                  alt={p.name}
                                  className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover"
                                />
                              ) : (
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-400">
                                  <ImageIcon size={20} aria-label="ยังไม่มีรูปสินค้า" />
                                </span>
                              )}
                              <div className="min-w-0">
                                <p className="font-bold text-navy-900">{p.name}</p>
                                {p.barcode && (
                                  <p className="font-mono text-[11px] text-slate-400">
                                    {p.barcode}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                              {p.category}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-brand-600">
                            {money(p.price)}
                          </td>
                          <td className="px-4 py-3.5 text-right text-slate-500">
                            {money(p.cost)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                p.stock === 0
                                  ? "bg-red-50 text-red-600"
                                  : low
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {p.stock} ชิ้น
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleQuickRestock(p, 10)}
                                className="rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                              >
                                +10
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
                                aria-label="แก้ไข"
                              >
                                <Pencil size={13} />
                              </button>
                              {confirmDeleteId === p.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(p.id)}
                                  className="rounded-lg bg-red-600 px-2 py-1 text-xs font-bold text-white hover:bg-red-700"
                                >
                                  ยืนยันลบ
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(p.id)}
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                  aria-label="ลบ"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
  );
}
