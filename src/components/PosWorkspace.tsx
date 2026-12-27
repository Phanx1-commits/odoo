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
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition ${
      active
        ? "bg-white text-navy-900 shadow-sm"
        : "text-white/80 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <PosContext.Provider value={store}>
      <div className="flex min-h-full flex-col bg-slate-50">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-gradient-to-r from-navy-950 via-navy-900 to-brand-700 shadow-lg shadow-navy-950/20 print:hidden">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              {!demo && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold text-white/90 backdrop-blur-sm transition hover:bg-white/20"
                >
                  <ArrowLeft size={16} />
                  <span className="hidden sm:inline">หน้าหลัก</span>
                </button>
              )}

              <div className="flex items-center gap-3 min-w-0">
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-700 shadow-md shadow-navy-950/25">
                  <ShoppingBag size={19} />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy-900 bg-amber-400" />
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-base font-extrabold tracking-tight text-white">
                    {site.site_name}
                  </h1>
                  <p className="truncate font-mono text-[11px] text-sky-200/80">
                    {site.subdomain}.odoo-app.local
                  </p>
                </div>
              </div>
            </div>

            <nav className="flex items-center gap-1 rounded-2xl bg-white/10 p-1 backdrop-blur-sm">
              <a
                href={`/pos${window.location.search}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("pos");
                }}
                className={tabClass(path === "/pos")}
              >
                <ShoppingCart size={15} />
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
                <Package size={15} />
                คลังสินค้า
                {lowStockCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      path === "/inventory"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-amber-400 text-navy-900"
                    }`}
                  >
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
                <BarChart3 size={15} />
                ยอดขาย
              </a>
            </nav>
          </div>
          <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-brand-400/60 to-transparent" />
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
