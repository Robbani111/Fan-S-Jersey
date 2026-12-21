import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  FileText,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShoppingBag,
  Trash2,
  UserCheck,
  Users,
  Shirt,
  ClipboardList,
} from 'lucide-react';
import { InvoiceModal } from './InvoiceModal.tsx';
import {
  COLLAR_OPTIONS,
  FABRIC_OPTIONS,
  formatBdt,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  SLEEVE_OPTIONS,
  type CollarType,
  type FabricType,
  type OrderRecord,
  type OrderStatus,
  type PaymentStatus,
  type ProductItem,
  type RegistrationField,
  type SleeveType,
  type StoreSettings,
} from '../shared/types.ts';

interface AdminPanelProps {
  onBackToStore: () => void;
  onStoreDataChanged: () => void;
}

type AdminTab = 'overview' | 'orders' | 'products' | 'fields' | 'settings' | 'customers';

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBackToStore, onStoreDataChanged }) => {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<{ email: string; name: string } | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Login / setup form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginName, setLoginName] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Admin workspace state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    totalPieces: 0,
    totalRevenue: 0,
    totalProducts: 0,
    totalCustomers: 0,
  });
  const [ordersList, setOrdersList] = useState<OrderRecord[]>([]);
  const [productsList, setProductsList] = useState<ProductItem[]>([]);
  const [fieldsList, setFieldsList] = useState<RegistrationField[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);
  const [customersList, setCustomersList] = useState<
    Array<{
      id: number;
      email: string;
      fullName: string;
      phone: string;
      emailVerified: boolean;
      customFields: Record<string, string>;
      createdAt: string;
    }>
  >([]);
  const [otpLogs, setOtpLogs] = useState<
    Array<{
      id: number;
      email: string;
      purpose: string;
      attempts: number;
      used: boolean;
      expiresAt: string;
      createdAt: string;
    }>
  >([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);

  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<OrderRecord | null>(null);

  // Add Product form
  const [newProduct, setNewProduct] = useState({
    nameBn: '',
    nameEn: '',
    category: 'football',
    descriptionBn: '',
    basePrice: 400,
    collarDefault: 'v_neck' as CollarType,
    sleeveDefault: 'half' as SleeveType,
    fabricDefault: 'dot_knit_160' as FabricType,
    primaryColor: '#046A4E',
    secondaryColor: '#FFFFFF',
    accentColor: '#0F172A',
    imageUrl: '/src/assets/images/jersey_emerald_football_1797852109928.jpg',
    featured: true,
  });

  // Add Registration Field form
  const [newField, setNewField] = useState({
    labelBn: '',
    labelEn: '',
    fieldKey: '',
    fieldType: 'text' as 'text' | 'tel' | 'textarea' | 'select' | 'email' | 'url',
    placeholderBn: '',
    optionsText: '',
    required: false,
  });

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      if (!adminToken) throw new Error('লগইন প্রয়োজন');
      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${adminToken}`);
      if (typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...init, headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'অপারেশন ব্যর্থ হয়েছে');
      return data;
    },
    [adminToken],
  );

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((d) => setNeedsSetup(Boolean(d.needsSetup)))
      .catch(() => setAuthError('এডমিন স্ট্যাটাস লোড করা যায়নি।'))
      .finally(() => setStatusLoading(false));
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!adminToken) return;
    setBusy(true);
    setError('');
    try {
      const [ov, ord, prod, fld, cust, otp] = await Promise.all([
        adminFetch('/api/admin/overview'),
        adminFetch('/api/admin/orders'),
        adminFetch('/api/admin/products'),
        adminFetch('/api/admin/registration-fields'),
        adminFetch('/api/admin/customers'),
        adminFetch('/api/admin/otp-logs'),
      ]);
      setStats(ov.stats);
      setSettingsForm(ov.settings);
      setOrdersList(ord.orders || []);
      setProductsList(prod.products || []);
      setFieldsList(fld.fields || []);
      setCustomersList(cust.customers || []);
      setOtpLogs(otp.logs || []);
      setSmtpConfigured(Boolean(otp.smtpConfigured));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ডাটা লোড করা যায়নি।');
    } finally {
      setBusy(false);
    }
  }, [adminToken, adminFetch]);

  useEffect(() => {
    if (adminToken) loadAllAdminData();
  }, [adminToken, loadAllAdminData]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const handleAdminSetupOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const payload = needsSetup
        ? { email: loginEmail.trim(), name: loginName.trim() || 'Admin', password: loginPassword }
        : { email: loginEmail.trim(), password: loginPassword };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'লগইন হয়নি।');
      setAdminToken(data.token);
      setAdminUser(data.admin);
      setNeedsSetup(false);
      setLoginPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'এডমিন অথেনটিকেশন ব্যর্থ হয়েছে।');
    } finally {
      setAuthBusy(false);
    }
  };

  // Order Actions
  const handleUpdateOrder = async (
    id: number,
    patch: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus; adminNote?: string },
  ) => {
    try {
      const data = await adminFetch(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setOrdersList((prev) => prev.map((o) => (o.id === id ? data.order : o)));
      showToast('অর্ডার আপডেট হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'আপডেট ব্যর্থ হয়েছে।');
    }
  };

  const handleDeleteOrder = async (id: number) => {
    try {
      await adminFetch(`/api/admin/orders/${id}`, { method: 'DELETE' });
      setOrdersList((prev) => prev.filter((o) => o.id !== id));
      showToast('অর্ডার ডিলিট হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ডিলিট ব্যর্থ হয়েছে।');
    }
  };

  // Product Actions
  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await adminFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(newProduct),
      });
      setProductsList((prev) => [data.product, ...prev]);
      setNewProduct((p) => ({ ...p, nameBn: '', nameEn: '', descriptionBn: '' }));
      onStoreDataChanged();
      showToast('নতুন প্রোডাক্ট যুক্ত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রোডাক্ট যুক্ত করা যায়নি।');
    }
  };

  const handleUpdateProduct = async (id: number, patch: Partial<ProductItem>) => {
    try {
      const data = await adminFetch(`/api/admin/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setProductsList((prev) => prev.map((p) => (p.id === id ? data.product : p)));
      onStoreDataChanged();
      showToast('প্রোডাক্ট আপডেট হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রোডাক্ট আপডেট ব্যর্থ হয়েছে।');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      setProductsList((prev) => prev.filter((p) => p.id !== id));
      onStoreDataChanged();
      showToast('প্রোডাক্ট ডিলিট হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রোডাক্ট ডিলিট করা যায়নি।');
    }
  };

  // Registration Field Builder Actions
  const handleAddField = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await adminFetch('/api/admin/registration-fields', {
        method: 'POST',
        body: JSON.stringify({
          labelBn: newField.labelBn,
          labelEn: newField.labelEn || newField.labelBn,
          fieldKey: newField.fieldKey || newField.labelEn || `custom_${Date.now()}`,
          fieldType: newField.fieldType,
          placeholderBn: newField.placeholderBn,
          options: newField.optionsText
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean),
          required: newField.required,
          sortOrder: fieldsList.length + 1,
        }),
      });
      setFieldsList((prev) => [...prev, data.field]);
      setNewField({
        labelBn: '',
        labelEn: '',
        fieldKey: '',
        fieldType: 'text',
        placeholderBn: '',
        optionsText: '',
        required: false,
      });
      onStoreDataChanged();
      showToast('নতুন রেজিস্ট্রেশন ফিল্ড যুক্ত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ফিল্ড যোগ করা যায়নি।');
    }
  };

  const handleUpdateField = async (id: number, patch: Partial<RegistrationField>) => {
    try {
      const data = await adminFetch(`/api/admin/registration-fields/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setFieldsList((prev) => prev.map((f) => (f.id === id ? data.field : f)));
      onStoreDataChanged();
      showToast('ফিল্ড আপডেট হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ফিল্ড আপডেট হয়নি।');
    }
  };

  const handleDeleteField = async (id: number) => {
    try {
      await adminFetch(`/api/admin/registration-fields/${id}`, { method: 'DELETE' });
      setFieldsList((prev) => prev.filter((f) => f.id !== id));
      onStoreDataChanged();
      showToast('ফিল্ড ডিলিট হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ফিল্ড ডিলিট করা যায়নি।');
    }
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      const data = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      setSettingsForm(data.settings);
      onStoreDataChanged();
      showToast('সেটিংস ও সর্বনিম্ন অর্ডার সংখ্যা সফলভাবে সেভ হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সেটিংস সেভ হয়নি।');
    }
  };

  const filteredOrders = ordersList.filter((o) => {
    if (orderFilter !== 'all' && o.orderStatus !== orderFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerSnapshot.fullName.toLowerCase().includes(q) ||
        o.customerSnapshot.email.toLowerCase().includes(q) ||
        o.teamName.toLowerCase().includes(q) ||
        o.paymentTrxId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ---- Separate Admin Login / First-Run Setup View ----
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            JerseyCraft Admin
          </span>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            স্টোরে ফিরে যান
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {needsSetup ? 'এডমিন অ্যাকাউন্ট সেটআপ করুন' : 'এডমিন প্যানেল লগইন'}
              </h1>
              <p className="text-sm text-slate-600 mt-1.5">
                {needsSetup
                  ? 'প্রথমবার এডমিন প্যানেল চালু করতে আপনার এডমিন ইমেইল ও নিরাপদ পাসওয়ার্ড সেট করুন।'
                  : 'অর্ডার, প্রোডাক্ট, ফর্ম বিল্ডার ও MOQ সেটিংস পরিচালনা করতে লগইন করুন।'}
              </p>
            </div>

            {statusLoading ? (
              <div className="text-sm text-slate-500">চেক করা হচ্ছে...</div>
            ) : (
              <form onSubmit={handleAdminSetupOrLogin} className="space-y-4">
                {needsSetup && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">নাম</label>
                    <input
                      type="text"
                      required
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      placeholder="আপনার নাম"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">এডমিন ইমেইল</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@jerseycraft.bd"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">পাসওয়ার্ড</label>
                  <input
                    type="password"
                    required
                    minLength={needsSetup ? 6 : 1}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-700"
                  />
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {authBusy
                    ? 'যাচাই হচ্ছে...'
                    : needsSetup
                      ? 'এডমিন সেটআপ সম্পন্ন করুন'
                      : 'লগইন করুন'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---- Authenticated Admin Workspace ----
  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'ওভারভিউ', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'orders', label: 'অর্ডার ম্যানেজমেন্ট', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'products', label: 'প্রোডাক্ট ও দাম', icon: <Shirt className="w-4 h-4" /> },
    { id: 'fields', label: 'রেজিস্ট্রেশন ফর্ম', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'settings', label: 'MOQ ও পেমেন্ট', icon: <Settings className="w-4 h-4" /> },
    { id: 'customers', label: 'কাস্টমার ও OTP', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <div className="font-display text-lg font-bold tracking-tight text-slate-900">
              JerseyCraft
            </div>
            <div className="text-xs text-slate-500">এডমিন প্যানেল</div>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto p-4 border-t border-slate-100 space-y-2 hidden lg:block">
          <div className="text-xs font-semibold text-slate-800 truncate">{adminUser?.name}</div>
          <div className="text-[11px] text-slate-500 truncate">{adminUser?.email}</div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="flex-1 py-2 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              স্টোর দেখুন
            </button>
            <button
              type="button"
              onClick={() => {
                setAdminToken(null);
                setAdminUser(null);
              }}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
              aria-label="লগআউট"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <h1 className="text-lg font-bold text-slate-900">
            {navItems.find((x) => x.id === tab)?.label}
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAllAdminData}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              রিফ্রেশ
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="lg:hidden px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
            >
              স্টোর
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 max-w-6xl">
          {notice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              {notice}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'মোট অর্ডার', value: String(stats.totalOrders) },
                  { label: 'অপেক্ষমাণ অর্ডার', value: String(stats.pendingOrders) },
                  { label: 'মোট জার্সি পিস', value: String(stats.totalPieces) },
                  { label: 'মোট বিক্রয় মূল্য', value: formatBdt(stats.totalRevenue) },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs text-slate-500">{kpi.label}</div>
                    <div className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">সাম্প্রতিক অর্ডার</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    সব অর্ডার দেখুন
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4 text-left">অর্ডার কোড</th>
                        <th className="py-2.5 px-4 text-left">কাস্টমার</th>
                        <th className="py-2.5 px-4 text-right">পিস</th>
                        <th className="py-2.5 px-4 text-right">মোট</th>
                        <th className="py-2.5 px-4 text-left">অবস্থা</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordersList.slice(0, 6).map((o) => (
                        <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono text-xs font-semibold">{o.orderCode}</td>
                          <td className="py-3 px-4 text-xs text-slate-700">{o.customerSnapshot.fullName}</td>
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                            {o.totalQuantity}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                            {formatBdt(o.totalAmount)}
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-slate-700">
                            {ORDER_STATUS_LABELS[o.orderStatus]?.bn}
                          </td>
                        </tr>
                      ))}
                      {ordersList.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                            এখনো কোনো অর্ডার আসেনি।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="অর্ডার কোড, নাম, ইমেইল বা TrxID খুঁজুন..."
                  className="flex-1 min-w-[240px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-700"
                />
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="all">সব অবস্থা</option>
                  {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.bn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div key={order.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono text-sm font-bold text-slate-900">
                            {order.orderCode}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-sm font-semibold text-slate-800">
                            {order.productName}
                          </span>
                          {order.teamName && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="text-xs text-slate-600">{order.teamName}</span>
                            </>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {order.customerSnapshot.fullName} · {order.customerSnapshot.email} ·{' '}
                          <span className="font-mono">{order.customerSnapshot.phone || '—'}</span>
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          পেমেন্ট: {PAYMENT_METHOD_LABELS[order.paymentMethod]?.bn}
                          {order.paymentTrxId && (
                            <span className="font-mono"> · TrxID: {order.paymentTrxId}</span>
                          )}
                          {order.paymentSenderNumber && (
                            <span className="font-mono"> ({order.paymentSenderNumber})</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right mr-2">
                          <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                            {formatBdt(order.totalAmount)}
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums">
                            {order.totalQuantity} পিস
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          PDF / বিস্তারিত
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order.id)}
                          className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label="অর্ডার ডিলিট"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                      <select
                        value={order.orderStatus}
                        onChange={(e) =>
                          handleUpdateOrder(order.id, { orderStatus: e.target.value as OrderStatus })
                        }
                        className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            অর্ডার: {v.bn}
                          </option>
                        ))}
                      </select>

                      <select
                        value={order.paymentStatus}
                        onChange={(e) =>
                          handleUpdateOrder(order.id, { paymentStatus: e.target.value as PaymentStatus })
                        }
                        className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                      >
                        {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            পেমেন্ট: {v.bn}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        defaultValue={order.adminNote}
                        placeholder="এডমিন নোট লিখে এন্টার দিন..."
                        onBlur={(e) => {
                          if (e.target.value !== order.adminNote) {
                            handleUpdateOrder(order.id, { adminNote: e.target.value });
                          }
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                ))}

                {filteredOrders.length === 0 && (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                    কোনো অর্ডার পাওয়া যায়নি।
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PRODUCTS TAB */}
          {tab === 'products' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddProduct}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="text-sm font-bold text-slate-900">নতুন জার্সি প্রোডাক্ট যুক্ত করুন</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="নাম (বাংলায়)"
                    value={newProduct.nameBn}
                    onChange={(e) => setNewProduct((p) => ({ ...p, nameBn: e.target.value }))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                  <input
                    placeholder="Name (English)"
                    value={newProduct.nameEn}
                    onChange={(e) => setNewProduct((p) => ({ ...p, nameEn: e.target.value }))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                  <input
                    required
                    type="number"
                    min={50}
                    placeholder="মূল্য (টাকা)"
                    value={newProduct.basePrice}
                    onChange={(e) =>
                      setNewProduct((p) => ({ ...p, basePrice: Number(e.target.value) || 0 }))
                    }
                    className="px-3.5 py-2 rounded-lg border border-slate-200 font-mono text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct((p) => ({ ...p, category: e.target.value }))}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                  >
                    <option value="football">ফুটবল</option>
                    <option value="cricket">ক্রিকেট</option>
                    <option value="esports">ই-স্পোর্টস</option>
                    <option value="training">ট্রেনিং / ম্যারাথন</option>
                  </select>
                  <select
                    value={newProduct.collarDefault}
                    onChange={(e) =>
                      setNewProduct((p) => ({ ...p, collarDefault: e.target.value as CollarType }))
                    }
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                  >
                    {COLLAR_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.labelBn}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newProduct.sleeveDefault}
                    onChange={(e) =>
                      setNewProduct((p) => ({ ...p, sleeveDefault: e.target.value as SleeveType }))
                    }
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                  >
                    {SLEEVE_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.labelBn}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newProduct.fabricDefault}
                    onChange={(e) =>
                      setNewProduct((p) => ({ ...p, fabricDefault: e.target.value as FabricType }))
                    }
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                  >
                    {FABRIC_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.labelBn}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    placeholder="ছবির URL (/src/assets/images/... অথবা https://...)"
                    value={newProduct.imageUrl}
                    onChange={(e) => setNewProduct((p) => ({ ...p, imageUrl: e.target.value }))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                  <input
                    placeholder="সংক্ষিপ্ত বিবরণ"
                    value={newProduct.descriptionBn}
                    onChange={(e) => setNewProduct((p) => ({ ...p, descriptionBn: e.target.value }))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  প্রোডাক্ট যুক্ত করুন
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {productsList.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex gap-4 items-start"
                  >
                    <div className="w-24 h-20 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                      {product.imageUrl && (
                        <img
                          src={product.imageUrl}
                          alt={product.nameBn}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {product.nameBn}
                          </div>
                          <div className="text-xs text-slate-500">{product.category}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          aria-label="প্রোডাক্ট ডিলিট"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-[11px] text-slate-500">দাম (৳):</label>
                        <input
                          type="number"
                          defaultValue={product.basePrice}
                          onBlur={(e) => {
                            const val = Math.floor(Number(e.target.value));
                            if (val > 0 && val !== product.basePrice) {
                              handleUpdateProduct(product.id, { basePrice: val });
                            }
                          }}
                          className="w-24 px-2 py-1 border border-slate-200 rounded-md font-mono text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateProduct(product.id, { active: !product.active })}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                            product.active
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {product.active ? 'সক্রিয়' : 'বন্ধ'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DYNAMIC REGISTRATION FORM BUILDER */}
          {tab === 'fields' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    রেজিস্ট্রেশন ফর্মে নতুন তথ্য/ফিল্ড যোগ করুন
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    এখানে যে ফিল্ডগুলো চালু থাকবে, কাস্টমার রেজিস্ট্রেশন করার সময় ঠিক সেগুলোই পূরণ করতে হবে।
                  </p>
                </div>

                <form onSubmit={handleAddField} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="ফিল্ডের নাম (বাংলায়) যেমন: হোয়াটসঅ্যাপ নম্বর"
                    value={newField.labelBn}
                    onChange={(e) => setNewField((f) => ({ ...f, labelBn: e.target.value }))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                  <input
                    placeholder="Field Key (english, e.g. whatsapp_number)"
                    value={newField.fieldKey}
                    onChange={(e) => setNewField((f) => ({ ...f, fieldKey: e.target.value }))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                  <select
                    value={newField.fieldType}
                    onChange={(e) =>
                      setNewField((f) => ({
                        ...f,
                        fieldType: e.target.value as typeof newField.fieldType,
                      }))
                    }
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                  >
                    <option value="text">টেক্সট (Text)</option>
                    <option value="tel">ফোন নম্বর (Phone)</option>
                    <option value="textarea">বড় ঠিকানা/মন্তব্য (Textarea)</option>
                    <option value="select">ড্রপডাউন তালিকা (Select)</option>
                    <option value="email">ইমেইল (Email)</option>
                    <option value="url">লিংক / ফেসবুক URL</option>
                  </select>
                  <input
                    placeholder="প্লেসহোল্ডার টেক্সট"
                    value={newField.placeholderBn}
                    onChange={(e) => setNewField((f) => ({ ...f, placeholderBn: e.target.value }))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                  {newField.fieldType === 'select' && (
                    <input
                      placeholder="অপশনগুলো কমা দিয়ে লিখুন (ঢাকা, চট্টগ্রাম, ...)"
                      value={newField.optionsText}
                      onChange={(e) => setNewField((f) => ({ ...f, optionsText: e.target.value }))}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm sm:col-span-2"
                    />
                  )}
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 px-2">
                    <input
                      type="checkbox"
                      checked={newField.required}
                      onChange={(e) => setNewField((f) => ({ ...f, required: e.target.checked }))}
                    />
                    আবশ্যক (Required)
                  </label>
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      ফিল্ড যুক্ত করুন
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {fieldsList.map((field) => (
                  <div
                    key={field.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{field.labelBn}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {field.fieldKey} · {field.fieldType}
                        {field.options?.length > 0 ? ` (${field.options.join(', ')})` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateField(field.id, { required: !field.required })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          field.required
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {field.required ? 'আবশ্যক' : 'ঐচ্ছিক'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateField(field.id, { enabled: !field.enabled })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          field.enabled
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {field.enabled ? 'চালু' : 'বন্ধ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteField(field.id)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        aria-label="ফিল্ড ডিলিট"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS TAB (MOQ & PAYMENT GATEWAY) */}
          {tab === 'settings' && settingsForm && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-2xl"
            >
              <h2 className="text-sm font-bold text-slate-900">
                স্টোর সেটিংস, সর্বনিম্ন অর্ডার (MOQ) এবং পেমেন্ট নম্বর
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    সর্বনিম্ন অর্ডার সংখ্যা (পিস)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={settingsForm.minOrderQuantity}
                    onChange={(e) =>
                      setSettingsForm((s) =>
                        s ? { ...s, minOrderQuantity: Number(e.target.value) || 1 } : s,
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ডেলিভারি চার্জ (টাকা)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.deliveryCharge}
                    onChange={(e) =>
                      setSettingsForm((s) =>
                        s ? { ...s, deliveryCharge: Number(e.target.value) || 0 } : s,
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    বিকাশ (bKash) নম্বর
                  </label>
                  <input
                    type="text"
                    value={settingsForm.bkashNumber}
                    onChange={(e) =>
                      setSettingsForm((s) => (s ? { ...s, bkashNumber: e.target.value } : s))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    নগদ (Nagad) নম্বর
                  </label>
                  <input
                    type="text"
                    value={settingsForm.nagadNumber}
                    onChange={(e) =>
                      setSettingsForm((s) => (s ? { ...s, nagadNumber: e.target.value } : s))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ডাচ-বাংলা / রকেট নম্বর
                  </label>
                  <input
                    type="text"
                    value={settingsForm.dbblNumber}
                    onChange={(e) =>
                      setSettingsForm((s) => (s ? { ...s, dbblNumber: e.target.value } : s))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">ব্র্যান্ডের নাম</label>
                  <input
                    type="text"
                    value={settingsForm.brandName}
                    onChange={(e) =>
                      setSettingsForm((s) => (s ? { ...s, brandName: e.target.value } : s))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">সাপোর্ট ফোন</label>
                  <input
                    type="text"
                    value={settingsForm.supportPhone}
                    onChange={(e) =>
                      setSettingsForm((s) => (s ? { ...s, supportPhone: e.target.value } : s))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                সেটিংস সেভ করুন
              </button>
            </form>
          )}

          {/* CUSTOMERS & OTP LOGS TAB */}
          {tab === 'customers' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">ইমেইল OTP সিস্টেম অবস্থা</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {smtpConfigured
                      ? 'SMTP কনফিগার করা আছে — কাস্টমারদের আসল ইমেইলে OTP পাঠানো হচ্ছে।'
                      : 'প্রিভিউ মোডে চলছে — আসল ইমেইল পাঠাতে .env এ SMTP_HOST, SMTP_USER ও SMTP_PASS যুক্ত করুন।'}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-lg ${
                    smtpConfigured ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {smtpConfigured ? 'SMTP সক্রিয়' : 'প্রিভিউ OTP মোড'}
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 text-sm font-bold text-slate-900">
                  নিবন্ধিত কাস্টমার ({customersList.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4 text-left">নাম</th>
                        <th className="py-2.5 px-4 text-left">ইমেইল</th>
                        <th className="py-2.5 px-4 text-left">মোবাইল</th>
                        <th className="py-2.5 px-4 text-left">ভেরিফাইড</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customersList.map((c) => (
                        <tr key={c.id} className="border-t border-slate-100">
                          <td className="py-2.5 px-4 font-medium">{c.fullName || '—'}</td>
                          <td className="py-2.5 px-4 text-xs font-mono">{c.email}</td>
                          <td className="py-2.5 px-4 text-xs font-mono">{c.phone || '—'}</td>
                          <td className="py-2.5 px-4 text-xs">
                            {c.emailVerified ? 'হ্যাঁ' : 'না'}
                          </td>
                        </tr>
                      ))}
                      {customersList.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                            কোনো নিবন্ধিত কাস্টমার নেই।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 text-sm font-bold text-slate-900">
                  সাম্প্রতিক OTP লগ ({otpLogs.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4 text-left">ইমেইল</th>
                        <th className="py-2.5 px-4 text-left">উদ্দেশ্য</th>
                        <th className="py-2.5 px-4 text-center">ব্যবহৃত</th>
                        <th className="py-2.5 px-4 text-center">চেষ্টা</th>
                        <th className="py-2.5 px-4 text-right">সময়</th>
                      </tr>
                    </thead>
                    <tbody>
                      {otpLogs.map((log) => (
                        <tr key={log.id} className="border-t border-slate-100 text-xs">
                          <td className="py-2.5 px-4 font-mono">{log.email}</td>
                          <td className="py-2.5 px-4">{log.purpose}</td>
                          <td className="py-2.5 px-4 text-center">{log.used ? 'হ্যাঁ' : 'না'}</td>
                          <td className="py-2.5 px-4 text-center font-mono">{log.attempts}</td>
                          <td className="py-2.5 px-4 text-right font-mono text-slate-500">
                            {new Date(log.createdAt).toLocaleString('bn-BD')}
                          </td>
                        </tr>
                      ))}
                      {otpLogs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                            এখনো কোনো OTP লগ নেই।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {selectedInvoice && settingsForm && (
        <InvoiceModal
          order={selectedInvoice}
          settings={settingsForm}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
};
