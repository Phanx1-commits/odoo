import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Loader2,
  Package,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import type { RentedWebsite } from "./RentWebsiteModal";
import InventoryPage from "../pages/InventoryPage";
import PosPage from "../pages/PosPage";
import SalesPage from "../pages/SalesPage";
import { PosContext } from "../pages/posContext";
import { usePosState } from "../pages/usePosState";
import ProductFormModal from "./ProductFormModal";
import ReceiptModal from "./ReceiptModal";

type PosWorkspaceProps = {
  site: RentedWebsite;
  onBack: () => void;
  /** Demo mode: uses sample data in memory and does not touch Supabase. */
  demo?: boolean;
};

export default function PosWorkspace({
  site,
  onBack,
  demo = false,
}: PosWorkspaceProps) {
  const store = usePosState(site, demo);
  const { path, navigate, toast, setToast, loading, lowStockCount } = store;

  const tabClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 border-b-2 pb-1.5 text-sm font-bold transition ${
      active
        ? "border-brand-600 text-brand-700"
        : "border-transparent text-slate-500 hover:text-navy-900"
    }`;

  return (
    <PosContext.Provider value={store}>
      <div className="flex min-h-full flex-col bg-slate-50">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md print:hidden">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              {!demo && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <ArrowLeft size={16} />
                  <span className="hidden sm:inline">หน้าหลัก</span>
                </button>
              )}

              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                  <ShoppingBag size={18} />
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-extrabold text-navy-900 sm:text-base">
                    {site.site_name}
                  </h1>
                  <p className="truncate font-mono text-[11px] text-brand-600">
                    {site.subdomain}.odoo-app.local
                  </p>
                </div>
              </div>
            </div>

            <nav className="flex items-center gap-6">
              <a
                href={`/pos${window.location.search}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("pos");
                }}
                className={tabClass(path === "/pos")}
              >
                <ShoppingCart size={16} />
                ขายหน้าร้าน
              </a>
              <a
                href={`/inventory${window.location.search}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("inventory");
                }}
                className={tabClass(path === "/inventory")}
              >
                <Package size={16} />
                คลังสินค้า
                {lowStockCount > 0 && (
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-700">
                    {lowStockCount}
                  </span>
                )}
              </a>
              <a
                href={`/sales${window.location.search}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("sales");
                }}
                className={tabClass(path === "/sales")}
              >
                <BarChart3 size={16} />
                ยอดขาย
              </a>
            </nav>
          </div>
        </header>

        {/* Toast */}
        {toast && (
          <div className="mx-auto mt-4 w-full max-w-7xl px-4 sm:px-6 print:hidden">
            <div
              className={`animate-pop flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-sm font-medium ${
                toast.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              <span className="flex items-center gap-2">
                {toast.type === "ok" ? (
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle size={16} className="shrink-0 text-red-600" />
                )}
                {toast.text}
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-xs font-bold underline-offset-2 hover:underline"
              >
                ปิด
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 print:hidden">
          {loading ? (
            <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white py-20">
              <Loader2 size={28} className="animate-spin text-brand-600" />
            </div>
          ) : path === "/inventory" ? (
            <InventoryPage />
          ) : path === "/sales" ? (
            <SalesPage />
          ) : (
            <PosPage />
          )}
        </main>
      </div>

      <ProductFormModal />
      <ReceiptModal />
    </PosContext.Provider>
  );
}
