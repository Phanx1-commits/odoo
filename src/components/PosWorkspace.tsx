import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  Package,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Image as ImageIcon,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import PressableButton from "./PressableButton";
import type { RentedWebsite } from "./RentWebsiteModal";

type PosProduct = {
  id: string;
  site_id: string;
  name: string;
  image_url?: string | null;
  barcode: string | null;
  category: string;
  price: number;
  cost: number;
  stock: number;
  low_stock_threshold: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type PosSaleItem = {
  id?: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  qty: number;
  line_total: number;
};

type PosSale = {
  id: string;
  site_id: string;
  receipt_no: string;
  payment_method: "cash" | "transfer" | "card";
  subtotal: number;
  discount: number;
  total: number;
  total_cost: number;
  cash_received: number | null;
  change_amount: number | null;
  note: string | null;
  created_at: string;
  items?: PosSaleItem[];
};

type CartItem = {
  product: PosProduct;
  qty: number;
};

type Tab = "pos" | "inventory" | "sales";

type PosWorkspaceProps = {
  site: RentedWebsite;
  onBack: () => void;
  /** Demo mode: uses sample data in memory and does not touch Supabase. */
  demo?: boolean;
};

type ProductFormState = {
  id?: string;
  name: string;
  image_url: string;
  barcode: string;
  category: string;
  price: string;
  cost: string;
  stock: string;
  low_stock_threshold: string;
};

const EMPTY_FORM: ProductFormState = {
  name: "",
  image_url: "",
  barcode: "",
  category: "เครื่องดื่ม",
  price: "",
  cost: "",
  stock: "20",
  low_stock_threshold: "5",
};

const SAMPLE_PRODUCTS: Array<{
  name: string;
  image_url?: string;
  barcode: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  low_stock_threshold: number;
}> = [
  { name: "ขนมปังปิ้งเนยนมน้ำตาล", image_url: "/menus/butter-milk-sugar.png", barcode: "885000010000", category: "ขนมปังปิ้ง", price: 30, cost: 12, stock: 25, low_stock_threshold: 8 },
  { name: "ขนมปังปิ้งเนย", barcode: "885000010001", category: "ขนมปังปิ้ง", price: 25, cost: 10, stock: 30, low_stock_threshold: 8 },
  { name: "ขนมปังปิ้งนมข้น", barcode: "885000010002", category: "ขนมปังปิ้ง", price: 30, cost: 12, stock: 25, low_stock_threshold: 8 },
  { name: "ขนมปังปิ้งสังขยา", barcode: "885000010003", category: "ขนมปังปิ้ง", price: 30, cost: 12, stock: 20, low_stock_threshold: 8 },
  { name: "ขนมปังปิ้งช็อกโกแลต", barcode: "885000010004", category: "ขนมปังปิ้ง", price: 35, cost: 14, stock: 18, low_stock_threshold: 6 },
  { name: "ชาไทยเย็น", barcode: "885000020001", category: "เครื่องดื่ม", price: 35, cost: 15, stock: 40, low_stock_threshold: 10 },
  { name: "กาแฟเย็น", barcode: "885000020002", category: "เครื่องดื่ม", price: 40, cost: 18, stock: 36, low_stock_threshold: 10 },
];

function makeDemoProducts(siteId: string): PosProduct[] {
  const now = new Date().toISOString();
  return SAMPLE_PRODUCTS.map((p, i) => ({
    id: `demo-${i + 1}`,
    site_id: siteId,
    name: p.name,
    image_url: p.image_url ?? null,
    barcode: p.barcode,
    category: p.category,
    price: p.price,
    cost: p.cost,
    stock: p.stock,
    low_stock_threshold: p.low_stock_threshold,
    is_active: true,
    created_at: now,
    updated_at: now,
  }));
}

function money(val: number): string {
  return `฿${Number(val || 0).toLocaleString("th-TH", {
    minimumFractionDigits: Number(val) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatThaiDateTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

function paymentLabel(method: PosSale["payment_method"]): string {
  if (method === "transfer") return "โอนเงิน / QR";
  if (method === "card") return "บัตรเครดิต/เดบิต";
  return "เงินสด";
}

export default function PosWorkspace({ site, onBack, demo = false }: PosWorkspaceProps) {
  const [tab, setTab] = useState<Tab>("pos");
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [sales, setSales] = useState<PosSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // POS state
  const [posSearch, setPosSearch] = useState("");
  const [posCategory, setPosCategory] = useState("ทั้งหมด");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountInput, setDiscountInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PosSale["payment_method"]>("cash");
  const [cashReceivedInput, setCashReceivedInput] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  // Inventory state
  const [invSearch, setInvSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Receipt modal
  const [activeReceipt, setActiveReceipt] = useState<PosSale | null>(null);
  const [loadingReceiptId, setLoadingReceiptId] = useState<string | null>(null);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    if (demo) {
      setProducts((prev) =>
        prev.length > 0 ? prev : makeDemoProducts(site.id),
      );
      setSales((prev) => prev);
      setLoading(false);
      return;
    }
    const [prodRes, salesRes] = await Promise.all([
      supabase
        .from("pos_products")
        .select("*")
        .eq("site_id", site.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("pos_sales")
        .select("*")
        .eq("site_id", site.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (!prodRes.error && prodRes.data) {
      setProducts(
        prodRes.data.map((p) => ({
          ...p,
          price: Number(p.price),
          cost: Number(p.cost),
        })) as PosProduct[],
      );
    }
    if (!salesRes.error && salesRes.data) {
      setSales(
        salesRes.data.map((s) => ({
          ...s,
          subtotal: Number(s.subtotal),
          discount: Number(s.discount),
          total: Number(s.total),
          total_cost: Number(s.total_cost),
          cash_received: s.cash_received !== null ? Number(s.cash_received) : null,
          change_amount: s.change_amount !== null ? Number(s.change_amount) : null,
        })) as PosSale[],
      );
    }
    setLoading(false);
  }, [site.id, demo]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(products.map((p) => p.category)));
    return ["ทั้งหมด", ...uniq];
  }, [products]);

  const filteredPosProducts = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.is_active) return false;
      if (posCategory !== "ทั้งหมด" && p.category !== posCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.barcode ?? "").toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, posCategory, posSearch]);

  const filteredInvProducts = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.barcode ?? "").toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [products, invSearch]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.qty, 0),
    [cart],
  );
  const discount = useMemo(() => {
    const raw = Number(discountInput);
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    return Math.min(raw, subtotal);
  }, [discountInput, subtotal]);
  const total = Math.max(subtotal - discount, 0);
  const cashNum = useMemo(() => {
    if (cashReceivedInput.trim() === "") return total;
    const raw = Number(cashReceivedInput);
    return Number.isFinite(raw) ? raw : 0;
  }, [cashReceivedInput, total]);
  const changeAmount = Math.max(cashNum - total, 0);

  const todaySales = useMemo(() => {
    const todayStr = new Date().toLocaleDateString("th-TH");
    return sales.filter(
      (s) => new Date(s.created_at).toLocaleDateString("th-TH") === todayStr,
    );
  }, [sales]);

  const todayRevenue = useMemo(
    () => todaySales.reduce((sum, s) => sum + s.total, 0),
    [todaySales],
  );
  const totalProfit = useMemo(
    () => sales.reduce((sum, s) => sum + (s.total - s.total_cost), 0),
    [sales],
  );
  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.low_stock_threshold).length,
    [products],
  );

  function addToCart(product: PosProduct) {
    if (product.stock <= 0) {
      showToast("err", `สินค้า "${product.name}" หมดสต็อกแล้ว`);
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx === -1) return [...prev, { product, qty: 1 }];
      const currentQty = prev[idx].qty;
      if (currentQty >= product.stock) {
        showToast("err", `สต็อก "${product.name}" มีทั้งหมด ${product.stock} ชิ้น`);
        return prev;
      }
      return prev.map((i, k) => (k === idx ? { ...i, qty: i.qty + 1 } : i));
    });
  }

  function updateCartQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const next = item.qty + delta;
          if (next > item.product.stock) {
            showToast("err", `สต็อก "${item.product.name}" คงเหลือ ${item.product.stock} ชิ้น`);
            return item;
          }
          return { ...item, qty: next };
        })
        .filter((item) => item.qty > 0),
    );
  }

  function handleBarcodeEnter(e: FormEvent) {
    e.preventDefault();
    const q = posSearch.trim().toLowerCase();
    if (!q) return;
    const exactBarcode = products.find(
      (p) => p.is_active && (p.barcode ?? "").toLowerCase() === q,
    );
    if (exactBarcode) {
      addToCart(exactBarcode);
      setPosSearch("");
      showToast("ok", `เพิ่ม "${exactBarcode.name}" ลงตะกร้าแล้ว`);
    }
  }

  async function handleCheckout() {
    if (cart.length === 0) return;
    if (paymentMethod === "cash" && cashNum < total) {
      showToast("err", "จำนวนเงินสดที่รับน้อยกว่ายอดที่ต้องชำระ");
      return;
    }

    if (demo) {
      const createdAt = new Date().toISOString();
      const subtotalDemo = cart.reduce(
        (sum, item) => sum + item.product.price * item.qty,
        0,
      );
      const costDemo = cart.reduce(
        (sum, item) => sum + item.product.cost * item.qty,
        0,
      );
      const receipt: PosSale = {
        id: `demo-sale-${Date.now()}`,
        site_id: site.id,
        receipt_no: `DEMO-${String(sales.length + 1).padStart(4, "0")}`,
        payment_method: paymentMethod,
        subtotal: subtotalDemo,
        discount,
        total: Math.max(subtotalDemo - discount, 0),
        total_cost: costDemo,
        cash_received: paymentMethod === "cash" ? cashNum : null,
        change_amount: paymentMethod === "cash" ? changeAmount : null,
        note: "โหมดสาธิต",
        created_at: createdAt,
        items: cart.map((item) => ({
          product_id: item.product.id,
          product_name: item.product.name,
          unit_price: item.product.price,
          qty: item.qty,
          line_total: item.product.price * item.qty,
        })),
      };
      setProducts((prev) =>
        prev.map((p) => {
          const qty = cart.find((c) => c.product.id === p.id)?.qty ?? 0;
          return qty > 0 ? { ...p, stock: Math.max(p.stock - qty, 0) } : p;
        }),
      );
      setSales((prev) => [receipt, ...prev]);
      setActiveReceipt(receipt);
      setCart([]);
      setDiscountInput("");
      setCashReceivedInput("");
      showToast("ok", `ชำระเงินสำเร็จ (โหมดสาธิต) เลขที่ใบเสร็จ ${receipt.receipt_no}`);
      return;
    }

    setCheckingOut(true);
    try {
      const payload = cart.map((item) => ({
        product_id: item.product.id,
        qty: item.qty,
      }));
      const { data, error } = await supabase.rpc("pos_complete_sale", {
        p_site_id: site.id,
        p_items: payload,
        p_payment_method: paymentMethod,
        p_discount: discount,
        p_cash_received: paymentMethod === "cash" ? cashNum : null,
      });

      if (error) {
        showToast("err", error.message);
        return;
      }

      const receipt = data as PosSale;
      setActiveReceipt(receipt);
      setCart([]);
      setDiscountInput("");
      setCashReceivedInput("");
      showToast("ok", `ชำระเงินสำเร็จ! เลขที่ใบเสร็จ ${receipt.receipt_no}`);
      await loadAll();
    } catch {
      showToast("err", "ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาลองใหม่");
    } finally {
      setCheckingOut(false);
    }
  }

  async function handleSeedSamples() {
    if (demo) {
      setProducts(makeDemoProducts(site.id));
      setCart([]);
      showToast("ok", "เพิ่มสินค้าตัวอย่าง 7 รายการเรียบร้อยแล้ว (โหมดสาธิต)");
      return;
    }
    setSeeding(true);
    const rows = SAMPLE_PRODUCTS.map((p) => ({
      site_id: site.id,
      name: p.name,
      barcode: p.barcode,
      category: p.category,
      price: p.price,
      cost: p.cost,
      stock: p.stock,
      low_stock_threshold: p.low_stock_threshold,
    }));
    const { error } = await supabase.from("pos_products").insert(rows);
    setSeeding(false);
    if (error) {
      showToast("err", `เพิ่มสินค้าตัวอย่างไม่สำเร็จ: ${error.message}`);
      return;
    }
    showToast("ok", "เพิ่มสินค้าตัวอย่าง 7 รายการเรียบร้อยแล้ว!");
    await loadAll();
  }

  function openAddProduct() {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function handleImageFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("err", "กรุณาเลือกไฟล์รูปภาพ");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast("err", "รูปต้องมีขนาดไม่เกิน 3 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      setForm((f) => ({ ...f, image_url: String(reader.result ?? "") }));
    reader.readAsDataURL(file);
  }

  function openEditProduct(p: PosProduct) {
    setForm({
      id: p.id,
      name: p.name,
      image_url: p.image_url ?? "",
      barcode: p.barcode ?? "",
      category: p.category,
      price: String(p.price),
      cost: String(p.cost),
      stock: String(p.stock),
      low_stock_threshold: String(p.low_stock_threshold),
    });
    setFormOpen(true);
  }

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    const price = Number(form.price);
    const cost = Number(form.cost || 0);
    const stock = Number(form.stock || 0);
    const lowStock = Number(form.low_stock_threshold || 5);

    if (!name) {
      showToast("err", "กรุณากรอกชื่อสินค้า");
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      showToast("err", "กรุณากรอกราคาขายให้ถูกต้อง");
      return;
    }

    const payload = {
      site_id: site.id,
      name,
      barcode: form.barcode.trim() || null,
      category: form.category.trim() || "ทั่วไป",
      price,
      cost: Number.isFinite(cost) && cost >= 0 ? cost : 0,
      stock: Number.isInteger(stock) && stock >= 0 ? stock : 0,
      low_stock_threshold: Number.isInteger(lowStock) && lowStock >= 0 ? lowStock : 5,
    };

    if (demo) {
      const now = new Date().toISOString();
      const imageUrl = form.image_url.trim() || null;
      setProducts((prev) =>
        form.id
          ? prev.map((p) =>
              p.id === form.id
                ? {
                    ...p,
                    ...payload,
                    barcode: payload.barcode,
                    image_url: imageUrl,
                    updated_at: now,
                  }
                : p,
            )
          : [
              {
                ...payload,
                id: `demo-${Date.now()}`,
                image_url: imageUrl,
                is_active: true,
                created_at: now,
                updated_at: now,
              },
              ...prev,
            ],
      );
      setFormOpen(false);
      showToast("ok", form.id ? "แก้ไขสินค้าเรียบร้อยแล้ว (โหมดสาธิต)" : "เพิ่มสินค้าใหม่เรียบร้อยแล้ว (โหมดสาธิต)");
      return;
    }

    setSavingProduct(true);

    const res = form.id
      ? await supabase.from("pos_products").update(payload).eq("id", form.id)
      : await supabase.from("pos_products").insert(payload);

    setSavingProduct(false);
    if (res.error) {
      showToast(
        "err",
        res.error.code === "23505"
          ? "รหัสบาร์โค้ดนี้มีอยู่ในร้านแล้ว"
          : `บันทึกสินค้าไม่สำเร็จ: ${res.error.message}`,
      );
      return;
    }

    setFormOpen(false);
    showToast("ok", form.id ? "แก้ไขสินค้าเรียบร้อยแล้ว" : "เพิ่มสินค้าใหม่เรียบร้อยแล้ว");
    await loadAll();
  }

  async function handleQuickRestock(p: PosProduct, amount: number) {
    if (demo) {
      setProducts((prev) =>
        prev.map((row) =>
          row.id === p.id ? { ...row, stock: row.stock + amount } : row,
        ),
      );
      showToast("ok", `เติมสต็อก "${p.name}" +${amount} ชิ้นแล้ว (โหมดสาธิต)`);
      return;
    }
    const { error } = await supabase
      .from("pos_products")
      .update({ stock: p.stock + amount })
      .eq("id", p.id);
    if (error) {
      showToast("err", error.message);
      return;
    }
    showToast("ok", `เติมสต็อก "${p.name}" +${amount} ชิ้นแล้ว`);
    await loadAll();
  }

  async function handleDeleteProduct(id: string) {
    if (demo) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setCart((prev) => prev.filter((item) => item.product.id !== id));
      setConfirmDeleteId(null);
      showToast("ok", "ลบสินค้าเรียบร้อยแล้ว (โหมดสาธิต)");
      return;
    }
    const { error } = await supabase.from("pos_products").delete().eq("id", id);
    setConfirmDeleteId(null);
    if (error) {
      showToast("err", error.message);
      return;
    }
    setCart((prev) => prev.filter((item) => item.product.id !== id));
    showToast("ok", "ลบสินค้าเรียบร้อยแล้ว");
    await loadAll();
  }

  async function openReceipt(sale: PosSale) {
    if (demo) {
      setActiveReceipt(sale);
      return;
    }
    setLoadingReceiptId(sale.id);
    const { data, error } = await supabase
      .from("pos_sale_items")
      .select("id, product_id, product_name, unit_price, qty, line_total")
      .eq("sale_id", sale.id);
    setLoadingReceiptId(null);
    if (!error && data) {
      setActiveReceipt({
        ...sale,
        items: data.map((i) => ({
          ...i,
          unit_price: Number(i.unit_price),
          line_total: Number(i.line_total),
        })) as PosSaleItem[],
      });
    } else {
      setActiveReceipt(sale);
    }
  }

  return (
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
            <button
              type="button"
              onClick={() => setTab("pos")}
              className={`inline-flex items-center gap-1.5 border-b-2 pb-1.5 text-sm font-bold transition ${
                tab === "pos"
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-slate-500 hover:text-navy-900"
              }`}
            >
              <ShoppingCart size={16} />
              ขายหน้าร้าน
            </button>
            <button
              type="button"
              onClick={() => setTab("inventory")}
              className={`inline-flex items-center gap-1.5 border-b-2 pb-1.5 text-sm font-bold transition ${
                tab === "inventory"
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-slate-500 hover:text-navy-900"
              }`}
            >
              <Package size={16} />
              คลังสินค้า
              {lowStockCount > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-700">
                  {lowStockCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab("sales")}
              className={`inline-flex items-center gap-1.5 border-b-2 pb-1.5 text-sm font-bold transition ${
                tab === "sales"
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-slate-500 hover:text-navy-900"
              }`}
            >
              <BarChart3 size={16} />
              ยอดขาย
            </button>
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
        ) : tab === "pos" ? (
          /* ===================== TAB 1: POS REGISTER ===================== */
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
        ) : tab === "inventory" ? (
          /* ===================== TAB 2: INVENTORY ===================== */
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
                            <p className="font-bold text-navy-900">{p.name}</p>
                            {p.barcode && (
                              <p className="font-mono text-[11px] text-slate-400">
                                {p.barcode}
                              </p>
                            )}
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
        ) : (
          /* ===================== TAB 3: SALES & REPORTS ===================== */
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
        )}
      </main>

      {/* Product Add/Edit Modal */}
      {formOpen && (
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
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    placeholder="ทั่วไป"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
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
      )}

      {/* Receipt Modal (Printable) */}
      {activeReceipt && (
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
      )}
    </div>
  );
}
