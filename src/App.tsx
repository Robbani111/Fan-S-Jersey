import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  LogOut,
  Search,
  ShieldCheck,
  Truck,
  User,
  X,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, logOutFirebase } from './lib/firebase.ts';
import { AdminPanel } from './components/AdminPanel.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { CustomizerSection } from './components/CustomizerSection.tsx';
import { InvoiceModal } from './components/InvoiceModal.tsx';
import {
  CATEGORY_LABELS,
  formatBdt,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type CustomerProfile,
  type OrderRecord,
  type ProductItem,
  type RegistrationField,
  type StoreSettings,
} from './shared/types.ts';

const HERO_IMAGE = '/src/assets/images/hero_jersey_campaign_1797852108714.jpg';

const DEFAULT_SETTINGS: StoreSettings = {
  id: 1,
  brandName: 'JerseyCraft BD',
  minOrderQuantity: 10,
  deliveryCharge: 120,
  bkashNumber: '01711-234567',
  nagadNumber: '01811-234567',
  dbblNumber: '01911-234567',
  supportPhone: '+880 1711-234567',
  supportEmail: 'support@jerseycraft.bd',
};

export default function App() {
  const [route, setRoute] = useState<'store' | 'admin'>(() =>
    window.location.hash === '#/admin' || window.location.pathname === '/admin' ? 'admin' : 'store',
  );

  // Storefront data from PostgreSQL
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [registrationFields, setRegistrationFields] = useState<RegistrationField[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Storefront interaction state
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);

  // Customer Auth (token held strictly in React memory)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [isFirebaseSession, setIsFirebaseSession] = useState(false);

  // Modals & Drawers
  const [authModal, setAuthModal] = useState<{ open: boolean; mode: 'login' | 'register'; reason?: string }>({
    open: false,
    mode: 'register',
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<OrderRecord | null>(null);
  const [successOrder, setSuccessOrder] = useState<OrderRecord | null>(null);

  // Public Order Tracking
  const [trackCode, setTrackCode] = useState('');
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackResult, setTrackResult] = useState<{
    orderCode: string;
    productName: string;
    totalQuantity: number;
    orderStatus: OrderRecord['orderStatus'];
    paymentStatus: OrderRecord['paymentStatus'];
    paymentMethod: OrderRecord['paymentMethod'];
    totalAmount: number;
    teamName: string;
    createdAt: string;
  } | null>(null);
  const [trackError, setTrackError] = useState('');

  const loadBootstrap = useCallback(async () => {
    setLoadError('');
    try {
      const res = await fetch('/api/public/bootstrap');
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const snippet = (await res.text()).slice(0, 80).replace(/\s+/g, ' ').trim();
        throw new Error(
          `ব্যাকএন্ড API পাওয়া যায়নি (HTTP ${res.status} · ${contentType || 'unknown'})${snippet ? `: ${snippet}` : ''}`,
        );
      }
      const data = await res.json();
      if (!res.ok) {
        const extra = [data.code, data.detail].filter(Boolean).join(' · ');
        throw new Error(`${data.error || 'ডাটা লোড করা যায়নি।'}${extra ? ` (${extra})` : ''}`);
      }
      setSettings(data.settings || DEFAULT_SETTINGS);
      setProducts(data.products || []);
      setRegistrationFields(data.registrationFields || []);
      setSelectedProduct((prev) => prev || data.products?.[0] || null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  // Listen to Firebase Auth state for returning Google Sign-In users
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && !customerToken) {
        try {
          const token = await fbUser.getIdToken();
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setCustomerToken(token);
            setCustomer(data.user);
            setIsFirebaseSession(true);
          }
        } catch {
          // silently ignore expired/offline session check
        }
      }
    });
    return () => unsub();
  }, [customerToken]);

  const loadCustomerOrders = useCallback(async (token: string) => {
    setOrdersLoading(true);
    try {
      const res = await fetch('/api/orders/mine', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyOrders(data.orders || []);
      }
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const openAccountDrawer = () => {
    if (!customer || !customerToken) {
      setAuthModal({ open: true, mode: 'login' });
      return;
    }
    setAccountOpen(true);
    loadCustomerOrders(customerToken);
  };

  const handleLogoutCustomer = async () => {
    if (isFirebaseSession) {
      await logOutFirebase().catch(() => {});
    }
    setCustomer(null);
    setCustomerToken(null);
    setIsFirebaseSession(false);
    setMyOrders([]);
    setAccountOpen(false);
  };

  const handleCustomizeProduct = (product: ProductItem) => {
    setSelectedProduct(product);
    const el = document.getElementById('customizer');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    const code = trackCode.trim().toUpperCase();
    if (!code) {
      setTrackError('অর্ডার কোড লিখুন (যেমন: JC-2026-1234)।');
      return;
    }
    setTrackBusy(true);
    try {
      const res = await fetch(`/api/public/orders/track/${encodeURIComponent(code)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'অর্ডার পাওয়া যায়নি।');
      setTrackResult(data.order);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'অর্ডার ট্র্যাক করা যায়নি।');
    } finally {
      setTrackBusy(false);
    }
  };

  const goAdmin = () => {
    window.location.hash = '#/admin';
    setRoute('admin');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const goStore = () => {
    window.location.hash = '';
    setRoute('store');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  if (route === 'admin') {
    return <AdminPanel onBackToStore={goStore} onStoreDataChanged={loadBootstrap} />;
  }

  const filteredProducts =
    categoryFilter === 'all' ? products : products.filter((p) => p.category === categoryFilter);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            JerseyCraft
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#collection"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              ডিজাইন
            </a>
            <a
              href="#customizer"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              কাস্টমাইজার
            </a>
            <a
              href="#track"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              অর্ডার ট্র্যাক
            </a>
            <button
              type="button"
              onClick={openAccountDrawer}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {customer ? 'আমার অর্ডার' : 'লগইন'}
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA action */}
          <div className="flex items-center shrink-0">
            <a
              href="#customizer"
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              অর্ডার শুরু করুন
            </a>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Load Error Banner */}
        {loadError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-center justify-between gap-4">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={loadBootstrap}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                আবার চেষ্টা করুন
              </button>
            </div>
          </div>
        )}

        {/* Asymmetric 2-Column Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
              <div className="text-xs font-semibold text-emerald-700 tracking-wide">
                {settings.brandName} · বাংলাদেশ জুড়ে ডেলিভারি
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.15]">
                আপনার দলের জন্য প্রিমিয়াম কাস্টম জার্সি
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-lg">
                রেজিস্ট্রেশন ছাড়াই সব ডিজাইন দেখুন ও সাজিয়ে নিন। নিজের লোগো, পছন্দের কলার, হাতা, কাপড় ও সাইজ দিয়ে সরাসরি অর্ডার করুন—বিকাশ, নগদ, ডাচ-বাংলা অথবা পেমেন্ট ছাড়াই।
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href="#customizer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  জার্সি কাস্টমাইজ করুন
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#collection"
                  className="inline-flex items-center px-5 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  ডিজাইন দেখুন
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[300px] sm:min-h-[400px] rounded-2xl overflow-hidden bg-slate-200">
                <img
                  src={HERO_IMAGE}
                  alt="JerseyCraft প্রিমিয়াম কাস্টম ফুটবল ও ক্রিকেট জার্সি কালেকশন"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/65 via-black/25 to-transparent flex items-end p-6">
                  <p className="text-xs sm:text-sm font-medium text-white">
                    ফুটবল · ক্রিকেট · ই-স্পোর্টস · কর্পোরেট ও বিশ্ববিদ্যালয় ইভেন্ট
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Clean Full-Width Facts Row Below Hero Split */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {settings.minOrderQuantity} পিস
              </div>
              <div className="text-xs text-slate-600 mt-1">সর্বনিম্ন অর্ডার (এডমিন নির্ধারিত)</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {formatBdt(settings.deliveryCharge)}
              </div>
              <div className="text-xs text-slate-600 mt-1">সারা দেশে ডেলিভারি চার্জ</div>
            </div>
            <div>
              <div className="text-xl font-bold text-slate-900">bKash · Nagad · DBBL</div>
              <div className="text-xs text-slate-600 mt-1">অথবা পেমেন্ট ছাড়াই অর্ডার</div>
            </div>
            <div>
              <div className="text-xl font-bold text-slate-900">PDF ইনভয়েস ও OTP</div>
              <div className="text-xs text-slate-600 mt-1">নিরাপদ অর্ডার ও ইমেইল ভেরিফিকেশন</div>
            </div>
          </div>
        </section>

        {/* Featured Jersey Collection Grid */}
        <section id="collection" className="bg-white border-y border-slate-200 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold text-emerald-700 mb-2">ক্যাটালগ কালেকশন</p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  জনপ্রিয় জার্সি ডিজাইনসমূহ
                </h2>
              </div>

              {/* Interactive Segmented Category Filter */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto max-w-full">
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategoryFilter(key)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label.bn}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-3 animate-pulse">
                    <div className="aspect-[4/3] bg-slate-200 rounded-xl" />
                    <div className="h-4 w-2/3 bg-slate-200 rounded" />
                    <div className="h-3 w-1/3 bg-slate-100 rounded" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((product) => (
                  <article
                    key={product.id}
                    className="group flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.nameBn}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sm text-slate-400">
                          {product.nameBn}
                        </div>
                      )}
                    </div>

                    <div className="p-5 flex flex-col flex-1">
                      <div className="text-xs text-slate-500">
                        {CATEGORY_LABELS[product.category]?.bn || product.category}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-1">{product.nameBn}</h3>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 flex-1">
                        {product.descriptionBn}
                      </p>

                      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                        <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                          {formatBdt(product.basePrice)}
                          <span className="text-[11px] font-sans font-normal text-slate-500"> / পিস</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCustomizeProduct(product)}
                          className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          কাস্টমাইজ
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {!loading && filteredProducts.length === 0 && (
              <div className="py-12 text-center text-sm text-slate-500">
                এই ক্যাটাগরিতে এখনো কোনো ডিজাইন যুক্ত করা হয়নি।
              </div>
            )}
          </div>
        </section>

        {/* Live Customizer & Checkout Section */}
        <CustomizerSection
          selectedProduct={selectedProduct}
          products={products}
          settings={settings}
          customer={customer}
          customerToken={customerToken}
          onSelectProduct={setSelectedProduct}
          onRequireAuth={(reason) =>
            setAuthModal({ open: true, mode: 'register', reason })
          }
          onOrderCreated={(order) => {
            setSuccessOrder(order);
            if (customerToken) loadCustomerOrders(customerToken);
          }}
        />

        {/* Public Order Tracking Section */}
        <section id="track" className="bg-white border-t border-slate-200 py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold text-emerald-700">অর্ডার স্ট্যাটাস</p>
              <h2 className="text-2xl font-bold text-slate-900">আপনার অর্ডার ট্র্যাক করুন</h2>
              <p className="text-sm text-slate-600">
                অর্ডার করার পর প্রাপ্ত অর্ডার কোডটি (যেমন: JC-2026-1234) লিখে বর্তমান অবস্থা জানুন।
              </p>
            </div>

            <form onSubmit={handleTrackOrder} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="JC-2026-XXXX"
                className="flex-1 px-4 py-3 rounded-xl border border-slate-200 font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
              <button
                type="submit"
                disabled={trackBusy}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4" />
                {trackBusy ? 'খোঁজা হচ্ছে...' : 'অর্ডার খুঁজুন'}
              </button>
            </form>

            {trackError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 text-center">
                {trackError}
              </div>
            )}

            {trackResult && (
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-lg font-bold text-slate-900">
                    {trackResult.orderCode}
                  </div>
                  <div className="text-xs font-semibold text-emerald-800">
                    {ORDER_STATUS_LABELS[trackResult.orderStatus]?.bn} ·{' '}
                    {PAYMENT_STATUS_LABELS[trackResult.paymentStatus]?.bn}
                  </div>
                </div>
                <div className="text-sm text-slate-700">
                  {trackResult.productName}
                  {trackResult.teamName ? ` · ${trackResult.teamName}` : ''}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5" />
                    পরিমাণ: <strong className="font-mono">{trackResult.totalQuantity}</strong> পিস
                  </span>
                  <span>মোট: <strong className="font-mono">{formatBdt(trackResult.totalAmount)}</strong></span>
                  <span>মাধ্যম: {PAYMENT_METHOD_LABELS[trackResult.paymentMethod]?.bn}</span>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="bg-slate-950 text-slate-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="font-display text-lg font-bold text-white">{settings.brandName}</div>
            <p className="text-xs text-slate-400 mt-1">
              {settings.supportPhone} · {settings.supportEmail}
            </p>
            <p className="text-[11px] text-slate-500 mt-2">
              © {new Date().getFullYear()} {settings.brandName}. সর্বস্বত্ব সংরক্ষিত।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <a href="#collection" className="hover:text-white transition-colors">ডিজাইন</a>
            <a href="#customizer" className="hover:text-white transition-colors">কাস্টমাইজার</a>
            <a href="#track" className="hover:text-white transition-colors">অর্ডার ট্র্যাক</a>
            <button
              type="button"
              onClick={goAdmin}
              className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              এডমিন প্যানেল
            </button>
          </div>
        </div>
      </footer>

      {/* Order Confirmation Modal */}
      {successOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-7 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900">অর্ডার সফলভাবে জমা হয়েছে!</h2>
            <p className="text-sm text-slate-600">
              আপনার অর্ডার কোড হলো{' '}
              <span className="font-mono font-bold text-slate-900">{successOrder.orderCode}</span>।
              মোট {successOrder.totalQuantity} পিস জার্সি · {formatBdt(successOrder.totalAmount)}।
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveInvoice(successOrder);
                  setSuccessOrder(null);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                PDF ইনভয়েস ডাউনলোড
              </button>
              <button
                type="button"
                onClick={() => setSuccessOrder(null)}
                className="py-2.5 px-5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Account Drawer */}
      {accountOpen && customer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end">
          <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <User className="w-5 h-5 text-emerald-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{customer.fullName || customer.email}</div>
                  <div className="text-[11px] text-slate-500 truncate">{customer.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">আমার অর্ডার তালিকা ({myOrders.length})</h3>
              {ordersLoading ? (
                <p className="text-xs text-slate-500">লোড হচ্ছে...</p>
              ) : myOrders.length === 0 ? (
                <p className="text-xs text-slate-500">এখনো কোনো অর্ডার করা হয়নি।</p>
              ) : (
                myOrders.map((o) => (
                  <div key={o.id} className="border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-900">{o.orderCode}</span>
                      <span className="text-[11px] font-semibold text-emerald-800">
                        {ORDER_STATUS_LABELS[o.orderStatus]?.bn}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700">{o.productName}</div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono">{o.totalQuantity} পিস · {formatBdt(o.totalAmount)}</span>
                      <button
                        type="button"
                        onClick={() => setActiveInvoice(o)}
                        className="text-emerald-700 font-semibold hover:underline cursor-pointer"
                      >
                        PDF ইনভয়েস
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogoutCustomer}
                className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                লগআউট করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {authModal.open && (
        <AuthModal
          initialMode={authModal.mode}
          reasonMessage={authModal.reason}
          registrationFields={registrationFields}
          onClose={() => setAuthModal({ open: false, mode: 'register' })}
          onAuthenticated={({ token, user, isFirebase }) => {
            setCustomerToken(token);
            setCustomer(user);
            setIsFirebaseSession(isFirebase);
          }}
        />
      )}

      {/* Invoice Modal */}
      {activeInvoice && (
        <InvoiceModal
          order={activeInvoice}
          settings={settings}
          onClose={() => setActiveInvoice(null)}
        />
      )}
    </div>
  );
}
