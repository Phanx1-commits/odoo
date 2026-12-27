import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { supabase } from "../lib/supabase";
import type { RentedWebsite } from "../components/RentWebsiteModal";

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

type PosPath = "/pos" | "/inventory" | "/sales";

function normalizePath(p: string): PosPath {
  if (p.endsWith("/inventory")) return "/inventory";
  if (p.endsWith("/sales")) return "/sales";
  return "/pos";
}

export function usePosState(site: RentedWebsite, demo: boolean) {
  const [path, setPath] = useState<PosPath>(() =>
    normalizePath(window.location.pathname),
  );

  useEffect(() => {
    const onPop = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((next: "pos" | "inventory" | "sales") => {
    window.history.pushState({}, "", "/" + next + window.location.search);
    setPath(normalizePath("/" + next));
  }, []);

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
  const [categoryList, setCategoryList] = useState<string[]>(
    demo ? ["ขนมปังปิ้ง", "เครื่องดื่ม"] : [],
  );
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
      setCategoryList((prev) => {
        const merged = new Set(prev);
        prodRes.data.forEach((p) => {
          if (p.category) merged.add(String(p.category));
        });
        return [...merged];
      });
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

  const categories = useMemo(
    () => ["ทั้งหมด", ...categoryList],
    [categoryList],
  );

  function addCategory(raw: string) {
    const name = raw.trim();
    if (!name) return;
    setCategoryList((prev) => (prev.includes(name) ? prev : [...prev, name]));
  }

  function removeCategory(name: string) {
    setCategoryList((prev) => prev.filter((c) => c !== name));
    setPosCategory((prev) => (prev === name ? "ทั้งหมด" : prev));
    setForm((f) => (f.category === name ? { ...f, category: "" } : f));
  }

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

    addCategory(payload.category);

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

  return {
    site,
    demo,
    path,
    navigate,
    categoryList,
    addCategory,
    removeCategory,
    money,
    formatThaiDateTime,
    paymentLabel,
    total,
    changeAmount,
    activeReceipt,
    addToCart,
    cart,
    cashNum,
    cashReceivedInput,
    categories,
    checkingOut,
    confirmDeleteId,
    discount,
    discountInput,
    filteredInvProducts,
    filteredPosProducts,
    form,
    formOpen,
    handleBarcodeEnter,
    handleCheckout,
    handleDeleteProduct,
    handleImageFile,
    handleQuickRestock,
    handleSaveProduct,
    handleSeedSamples,
    invSearch,
    loadAll,
    loading,
    loadingReceiptId,
    lowStockCount,
    openAddProduct,
    openEditProduct,
    openReceipt,
    paymentMethod,
    posCategory,
    posSearch,
    products,
    sales,
    savingProduct,
    seeding,
    setActiveReceipt,
    setCart,
    setCashReceivedInput,
    setCheckingOut,
    setConfirmDeleteId,
    setDiscountInput,
    setForm,
    setFormOpen,
    setInvSearch,
    setLoading,
    setLoadingReceiptId,
    setPaymentMethod,
    setPosCategory,
    setPosSearch,
    setProducts,
    setSales,
    setSavingProduct,
    setSeeding,
    setToast,
    showToast,
    subtotal,
    toast,
    todayRevenue,
    todaySales,
    totalProfit,
    updateCartQty,
  };
}

export type PosStore = ReturnType<typeof usePosState>;
