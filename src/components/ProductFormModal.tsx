import { useState } from "react";
import {
  Loader2,
  Image as ImageIcon,
  X,
} from "lucide-react";
import PressableButton from "./PressableButton";
import { usePos } from "../pages/posContext";

export default function ProductFormModal() {
  const { addCategory, categoryList, form, formOpen, handleImageFile, handleSaveProduct, removeCategory, savingProduct, setForm, setFormOpen } = usePos();
  const [addingNew, setAddingNew] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  if (!formOpen) return null;

  function handleAddCategory() {
    const name = newCategory.trim();
    if (!name) return;
    addCategory(name);
    setForm((f) => ({ ...f, category: name }));
    setNewCategory("");
    setAddingNew(false);
  }
  return (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4 backdrop-blur-xs print:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFormOpen(false);
          }}
        >
          <div className="animate-pop w-full max-w-md rounded-3xl border border-sky-100 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-extrabold text-navy-900">
                {form.id ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-3.5 px-6 py-5">
              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  รูปสินค้า
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-slate-400">
                    {form.image_url ? (
                      <img
                        src={form.image_url}
                        alt="ตัวอย่างรูปสินค้า"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon size={24} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="block w-full text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-brand-700 hover:file:bg-brand-100"
                    />
                    <input
                      type="text"
                      value={form.image_url.startsWith("data:") ? "" : form.image_url}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, image_url: e.target.value }))
                      }
                      placeholder="หรือวางลิงก์รูป (https://...) ไม่เกิน 3 MB"
                      className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-brand-500"
                    />
                    {form.image_url && (
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, image_url: "" }))}
                        className="text-xs font-semibold text-red-500 hover:underline"
                      >
                        เอารูปออก
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-navy-900">
                  ชื่อสินค้า *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="เช่น กาแฟเย็น 16 ออนซ์"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    บาร์โค้ด / SKU
                  </label>
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
                    placeholder="8850..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    หมวดหมู่
                  </label>
                  <select
                    value={addingNew ? "__new__" : form.category}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "__new__") {
                        setAddingNew(true);
                      } else {
                        setAddingNew(false);
                        setForm((f) => ({ ...f, category: v }));
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  >
                    {!form.category && !addingNew && (
                      <option value="">— เลือกหมวดหมู่ —</option>
                    )}
                    {categoryList.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__new__">+ เพิ่มหมวดหมู่ใหม่</option>
                  </select>
                  {addingNew && (
                    <div className="mt-1.5 flex gap-1.5">
                      <input
                        type="text"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="ชื่อหมวดหมู่ใหม่"
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-brand-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700"
                      >
                        เพิ่ม
                      </button>
                    </div>
                  )}
                  {categoryList.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {categoryList.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {c}
                          <button
                            type="button"
                            onClick={() => removeCategory(c)}
                            aria-label={`ลบหมวดหมู่ ${c}`}
                            className="text-slate-400 hover:text-red-500"
                          >
                            <X size={11} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    ราคาขาย (฿) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    ต้นทุน (฿)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost}
                    onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    สต็อกคงเหลือ
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">
                    แจ้งเตือนสต็อกต่ำ
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.low_stock_threshold}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, low_stock_threshold: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <PressableButton
                  type="submit"
                  disabled={savingProduct}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingProduct && <Loader2 size={15} className="animate-spin" />}
                  บันทึกสินค้า
                </PressableButton>
              </div>
            </form>
          </div>
        </div>
  );
}
