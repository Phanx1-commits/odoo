import {
  Banknote,
  CreditCard,
  Loader2,
  Minus,
  Package,
  Plus,
  QrCode,
  Receipt,
  Image as ImageIcon,
  Search,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import PressableButton from "../components/PressableButton";
import { usePos } from "./posContext";

export default function PosPage() {
  const { addToCart, cart, cashNum, cashReceivedInput, categories, changeAmount, checkingOut, discountInput, filteredPosProducts, handleBarcodeEnter, handleCheckout, handleSeedSamples, money, openAddProduct, paymentMethod, posCategory, posSearch, products, seeding, setCart, setCashReceivedInput, setDiscountInput, setPaymentMethod, setPosCategory, setPosSearch, site, subtotal, total, updateCartQty } = usePos();
  return (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Product Grid */}
            <div className="lg:col-span-8">
              <form onSubmit={handleBarcodeEnter} className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <Search size={18} />
                  </span>
                  <input
                    type="text"
                    value={posSearch}
                    onChange={(e) => setPosSearch(e.target.value)}
                    placeholder="ค้นหาชื่อสินค้า หรือสแกนบาร์โค้ดแล้วกด Enter..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-navy-900 shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                  />
                </div>
              </form>

              {products.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPosCategory(cat)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        posCategory === cat
                          ? "bg-brand-600 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {products.length === 0 ? (
                <div className="mt-5 flex flex-col items-center justify-center rounded-3xl border border-dashed border-sky-200 bg-white px-6 py-16 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                    <Package size={28} />
                  </span>
                  <h2 className="mt-4 text-lg font-extrabold text-navy-900">
                    ยังไม่มีสินค้าในร้าน "{site.site_name}"
                  </h2>
                  <p className="mt-1 max-w-md text-sm text-slate-500">
                    เพิ่มสินค้าเอง หรือกดเพิ่มสินค้าตัวอย่างเพื่อลองทดสอบระบบขายหน้าร้านและออกใบเสร็จทันที
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    <PressableButton
                      type="button"
                      disabled={seeding}
                      onClick={handleSeedSamples}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
                    >
                      {seeding ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Sparkles size={16} />
                      )}
                      เพิ่มสินค้าตัวอย่าง 7 รายการ
                    </PressableButton>
                    <button
                      type="button"
                      onClick={openAddProduct}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Plus size={16} />
                      เพิ่มสินค้าเอง
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredPosProducts.map((p) => {
                    const out = p.stock <= 0;
                    const low = !out && p.stock <= p.low_stock_threshold;
                    const inCart = cart.find((c) => c.product.id === p.id)?.qty ?? 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={out}
                        onClick={() => addToCart(p)}
                        className={`relative flex flex-col overflow-hidden rounded-2xl text-left transition ${
                          out
                            ? "cursor-not-allowed opacity-55"
                            : inCart > 0
                              ? "ring-2 ring-brand-500/60"
                              : "hover:ring-2 hover:ring-brand-300/60"
                        }`}
                      >
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="aspect-square w-full bg-slate-100 object-contain"
                          />
                        ) : (
                          <div className="flex aspect-square w-full items-center justify-center bg-slate-200/70 text-slate-400">
                            <ImageIcon size={40} aria-label="ยังไม่มีรูปเมนู" />
                          </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 flex flex-col justify-between bg-gradient-to-t from-black/80 via-black/45 to-transparent p-4 text-white">
                          <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="rounded-lg bg-white/20 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                              {p.category}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                out
                                  ? "bg-red-50 text-red-600"
                                  : low
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {out ? "หมดสต็อก" : `เหลือ ${p.stock}`}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-white drop-shadow-sm">
                            {p.name}
                          </h3>
                          {p.barcode && (
                            <p className="mt-0.5 font-mono text-[11px] text-white/70">
                              {p.barcode}
                            </p>
                          )}
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-lg font-extrabold text-white drop-shadow-sm">
                              {money(p.price)}
                            </span>
                            {inCart > 0 && (
                              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">
                                ในตะกร้า {inCart}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Cart & Checkout */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
                    <ShoppingCart size={18} className="text-brand-600" />
                    ตะกร้าสินค้า
                  </h2>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-xs font-semibold text-red-500 hover:underline"
                    >
                      ล้างทั้งหมด
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-400">
                    กดเลือกสินค้าทางซ้ายเพื่อเริ่มคิดเงิน
                  </p>
                ) : (
                  <ul className="my-3 max-h-[280px] space-y-2.5 overflow-y-auto pr-1">
                    {cart.map(({ product, qty }) => (
                      <li
                        key={product.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-navy-900">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {money(product.price)} × {qty} ={" "}
                            <strong className="text-brand-700">
                              {money(product.price * qty)}
                            </strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="w-6 text-center text-sm font-bold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Totals & Payment */}
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">รวมสินค้า</span>
                    <span className="font-semibold text-navy-900">{money(subtotal)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm">
                    <label htmlFor="pos-discount" className="text-slate-500">
                      ส่วนลด (บาท)
                    </label>
                    <input
                      id="pos-discount"
                      type="number"
                      min="0"
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      placeholder="0"
                      className="w-24 rounded-lg border border-slate-200 px-2.5 py-1 text-right text-sm font-semibold outline-none focus:border-brand-500"
                    />
                  </div>

                  <div className="flex items-center justify-between border-t border-dashed border-slate-200 pt-2.5">
                    <span className="text-sm font-bold text-navy-900">ยอดสุทธิ</span>
                    <span className="text-2xl font-extrabold text-brand-600">
                      {money(total)}
                    </span>
                  </div>

                  {/* Payment method */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { key: "cash" as const, label: "เงินสด", icon: Banknote },
                      { key: "transfer" as const, label: "โอน/QR", icon: QrCode },
                      { key: "card" as const, label: "บัตร", icon: CreditCard },
                    ].map((m) => {
                      const Icon = m.icon;
                      const active = paymentMethod === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setPaymentMethod(m.key)}
                          className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-xs font-bold transition ${
                            active
                              ? "border-brand-500 bg-brand-50 text-brand-700"
                              : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          <Icon size={16} />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                  {paymentMethod === "cash" && cart.length > 0 && (
                    <div className="space-y-2 rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <label htmlFor="pos-cash" className="text-slate-600">
                          รับเงินสด
                        </label>
                        <input
                          id="pos-cash"
                          type="number"
                          min="0"
                          value={cashReceivedInput}
                          onChange={(e) => setCashReceivedInput(e.target.value)}
                          placeholder={String(total)}
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right font-bold outline-none focus:border-brand-500"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[total, 100, 500, 1000]
                          .filter((v, idx, arr) => v >= total && arr.indexOf(v) === idx)
                          .slice(0, 4)
                          .map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => setCashReceivedInput(String(amt))}
                              className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:border-brand-400"
                            >
                              {amt === total ? "พอดี" : `฿${amt}`}
                            </button>
                          ))}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">เงินทอน</span>
                        <span
                          className={`font-bold ${
                            cashNum < total ? "text-red-500" : "text-emerald-600"
                          }`}
                        >
                          {cashNum < total ? "เงินไม่พอ" : money(changeAmount)}
                        </span>
                      </div>
                    </div>
                  )}

                  <PressableButton
                    type="button"
                    disabled={cart.length === 0 || checkingOut}
                    onClick={handleCheckout}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-3 text-sm font-bold text-white shadow-md shadow-brand-500/25 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {checkingOut ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> กำลังบันทึกบิล...
                      </>
                    ) : (
                      <>
                        <Receipt size={16} /> ชำระเงิน & ออกใบเสร็จ
                      </>
                    )}
                  </PressableButton>
                </div>
              </div>
            </aside>
          </div>
  );
}
