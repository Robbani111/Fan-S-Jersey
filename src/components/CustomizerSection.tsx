import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { JerseyPreview } from './JerseyPreview.tsx';
import {
  calculateUnitPrice,
  COLLAR_OPTIONS,
  FABRIC_OPTIONS,
  formatBdt,
  JERSEY_SIZES,
  PAYMENT_METHOD_LABELS,
  PRINT_OPTIONS,
  SLEEVE_OPTIONS,
  type CollarType,
  type CustomerProfile,
  type FabricType,
  type OrderRecord,
  type PaymentMethod,
  type PlayerRow,
  type PrintMethod,
  type ProductItem,
  type SleeveType,
  type StoreSettings,
} from '../shared/types.ts';

interface CustomizerSectionProps {
  selectedProduct: ProductItem | null;
  products: ProductItem[];
  settings: StoreSettings;
  customer: CustomerProfile | null;
  customerToken: string | null;
  onSelectProduct: (product: ProductItem | null) => void;
  onRequireAuth: (message: string) => void;
  onOrderCreated: (order: OrderRecord) => void;
}

const COLOR_SWATCHES = [
  '#046A4E',
  '#0F172A',
  '#DC2626',
  '#1D4ED8',
  '#FFFFFF',
  '#F59E0B',
  '#7C2D12',
  '#334155',
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      reject(new Error('শুধুমাত্র PNG, JPG বা WEBP ফরম্যাটের ছবি আপলোড করুন।'));
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      reject(new Error('ছবির সাইজ সর্বোচ্চ ৩ MB হতে পারবে।'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি। আবার চেষ্টা করুন।'));
    reader.readAsDataURL(file);
  });
}

export const CustomizerSection: React.FC<CustomizerSectionProps> = ({
  selectedProduct,
  products,
  settings,
  customer,
  customerToken,
  onSelectProduct,
  onRequireAuth,
  onOrderCreated,
}) => {
  const [isCustomDesign, setIsCustomDesign] = useState(false);
  const [collarType, setCollarType] = useState<CollarType>('v_neck');
  const [sleeveType, setSleeveType] = useState<SleeveType>('half');
  const [fabricType, setFabricType] = useState<FabricType>('dot_knit_160');
  const [printMethod, setPrintMethod] = useState<PrintMethod>('sublimation');
  const [primaryColor, setPrimaryColor] = useState('#046A4E');
  const [secondaryColor, setSecondaryColor] = useState('#FFFFFF');
  const [accentColor, setAccentColor] = useState('#0F172A');
  const [teamName, setTeamName] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [customDesignDataUrl, setCustomDesignDataUrl] = useState('');

  const [sizeBreakdown, setSizeBreakdown] = useState<Record<string, number>>({
    S: 1,
    M: 3,
    L: 4,
    XL: 2,
    XXL: 0,
    '3XL': 0,
  });
  const [playerRoster, setPlayerRoster] = useState<PlayerRow[]>([]);
  const [showRoster, setShowRoster] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [paymentSenderNumber, setPaymentSenderNumber] = useState('');
  const [paymentTrxId, setPaymentTrxId] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [copiedNum, setCopiedNum] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (selectedProduct) {
      setIsCustomDesign(false);
      setCollarType(selectedProduct.collarDefault);
      setSleeveType(selectedProduct.sleeveDefault);
      setFabricType(selectedProduct.fabricDefault);
      setPrimaryColor(selectedProduct.primaryColor);
      setSecondaryColor(selectedProduct.secondaryColor);
      setAccentColor(selectedProduct.accentColor);
    }
  }, [selectedProduct]);

  const basePrice = isCustomDesign ? 420 : selectedProduct?.basePrice ?? products[0]?.basePrice ?? 380;
  const unitPrice = calculateUnitPrice(basePrice, collarType, sleeveType, fabricType, printMethod);
  const totalQuantity = JERSEY_SIZES.reduce((sum, sz) => sum + (sizeBreakdown[sz] || 0), 0);
  const subtotal = unitPrice * totalQuantity;
  const totalAmount = subtotal + (settings.deliveryCharge || 0);
  const minQty = settings.minOrderQuantity || 10;
  const meetsMoq = totalQuantity >= minQty;

  const merchantNumber =
    paymentMethod === 'bkash'
      ? settings.bkashNumber
      : paymentMethod === 'nagad'
        ? settings.nagadNumber
        : paymentMethod === 'dbbl'
          ? settings.dbblNumber
          : '';

  const handleSizeChange = (size: string, val: number) => {
    const clean = Math.max(0, Math.min(2000, Math.floor(val || 0)));
    setSizeBreakdown((prev) => ({ ...prev, [size]: clean }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const url = await readFileAsDataUrl(file);
      setLogoDataUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লোগো আপলোড হয়নি।');
    }
  };

  const handleCustomDesignUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const url = await readFileAsDataUrl(file);
      setCustomDesignDataUrl(url);
      setIsCustomDesign(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ডিজাইন আপলোড হয়নি।');
    }
  };

  const handleCopyNumber = async () => {
    if (!merchantNumber) return;
    try {
      await navigator.clipboard.writeText(merchantNumber);
      setCopiedNum(true);
      setTimeout(() => setCopiedNum(false), 1800);
    } catch {
      setCopiedNum(false);
    }
  };

  const addPlayerRow = () => {
    setPlayerRoster((prev) => [...prev, { name: '', number: '', size: 'L' }]);
    setShowRoster(true);
  };

  const updatePlayerRow = (idx: number, key: keyof PlayerRow, value: string) => {
    setPlayerRoster((prev) => prev.map((row, i) => (i === idx ? { ...row, [key]: value } : row)));
  };

  const removePlayerRow = (idx: number) => {
    setPlayerRoster((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!customer || !customerToken) {
      onRequireAuth('অর্ডার কনফার্ম করার জন্য অনুগ্রহ করে আগে রেজিস্ট্রেশন বা লগইন করুন। আপনার ডিজাইন সংরক্ষিত থাকবে।');
      return;
    }
    if (!meetsMoq) {
      setError(`সর্বনিম্ন ${minQty} পিস জার্সি অর্ডার করতে হবে। বর্তমানে নির্বাচন করা আছে ${totalQuantity} পিস।`);
      return;
    }
    if (isCustomDesign && !customDesignDataUrl) {
      setError('নিজের ডিজাইন অপশনের জন্য অনুগ্রহ করে একটি জার্সি ডিজাইনের ছবি আপলোড করুন।');
      return;
    }
    if (paymentMethod !== 'pay_later' && (!paymentSenderNumber.trim() || !paymentTrxId.trim())) {
      setError('মোবাইল পেমেন্টের জন্য প্রেরকের নম্বর ও ট্রানজেকশন আইডি (TrxID) লিখুন অথবা "পেমেন্ট ছাড়া অর্ডার" নির্বাচন করুন।');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          productId: isCustomDesign ? null : selectedProduct?.id ?? products[0]?.id ?? null,
          isCustomDesign,
          collarType,
          sleeveType,
          fabricType,
          printMethod,
          primaryColor,
          secondaryColor,
          accentColor,
          teamName: teamName.trim(),
          logoDataUrl,
          customDesignDataUrl,
          sizeBreakdown,
          playerRoster: playerRoster.filter((p) => p.name.trim() || p.number.trim()),
          paymentMethod,
          paymentSenderNumber: paymentSenderNumber.trim(),
          paymentTrxId: paymentTrxId.trim(),
          customerNote: customerNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'অর্ডার জমা দেওয়া যায়নি।');
      onOrderCreated(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার জমা দিতে সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="customizer" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-semibold text-emerald-700 mb-2">লাইভ জার্সি স্টুডিও</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            নিজের পছন্দমতো জার্সি সাজান
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-xl">
            লোগো আপলোড করুন, গলা ও হাতার ধরন বেছে নিন অথবা সম্পূর্ণ নিজের ডিজাইন জমা দিন। সর্বনিম্ন অর্ডার{' '}
            <span className="font-mono font-semibold text-slate-900">{minQty}</span> পিস।
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setIsCustomDesign(false)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isCustomDesign ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            আমাদের ডিজাইন
          </button>
          <button
            type="button"
            onClick={() => setIsCustomDesign(true)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCustomDesign ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            নিজের ডিজাইন আপলোড
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sticky Live Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          <JerseyPreview
            collarType={collarType}
            sleeveType={sleeveType}
            fabricType={fabricType}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            accentColor={accentColor}
            teamName={teamName}
            logoDataUrl={logoDataUrl}
            customDesignDataUrl={customDesignDataUrl}
            samplePlayerName={playerRoster[0]?.name}
            samplePlayerNumber={playerRoster[0]?.number}
          />

          {/* Compact Price & MOQ Summary Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">প্রতি পিস মূল্য</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{formatBdt(unitPrice)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">মোট জার্সি</span>
              <span className={`font-mono font-bold tabular-nums ${meetsMoq ? 'text-emerald-700' : 'text-rose-600'}`}>
                {totalQuantity} / সর্বনিম্ন {minQty} পিস
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${meetsMoq ? 'bg-emerald-600' : 'bg-amber-500'}`}
                style={{ width: `${Math.min(100, Math.round((totalQuantity / Math.max(1, minQty)) * 100))}%` }}
              />
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-sm">
              <span className="text-slate-600">ডেলিভারি চার্জ</span>
              <span className="font-mono text-slate-800 tabular-nums">{formatBdt(settings.deliveryCharge)}</span>
            </div>
            <div className="flex items-center justify-between text-base font-bold text-slate-900">
              <span>মোট প্রদেয়</span>
              <span className="font-mono text-emerald-800 tabular-nums">{formatBdt(totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Right Configuration Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Base Design or Custom Design Upload */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <h3 className="text-base font-bold text-slate-900">১. ডিজাইন ও লোগো</h3>

            {!isCustomDesign ? (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">বেস ডিজাইন নির্বাচন করুন</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {products.map((p) => {
                    const active = (selectedProduct?.id ?? products[0]?.id) === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectProduct(p)}
                        className={`text-left p-2 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-700 bg-emerald-50/50'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 mb-2">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt={p.nameBn}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                              ছবি নেই
                            </div>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-slate-900 truncate">{p.nameBn}</div>
                        <div className="text-[11px] font-mono text-slate-600 tabular-nums">
                          {formatBdt(p.basePrice)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  আপনার নিজস্ব জার্সি ডিজাইনের ছবি আপলোড করুন (PNG/JPG/WEBP) <span className="text-rose-600">*</span>
                </label>
                <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-emerald-600 rounded-xl p-6 bg-slate-50 cursor-pointer transition-colors">
                  {customDesignDataUrl ? (
                    <img
                      src={customDesignDataUrl}
                      alt="আপলোড করা ডিজাইন"
                      className="max-h-40 object-contain rounded-lg"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <>
                      <Upload className="w-6 h-6 text-slate-400" />
                      <span className="text-sm font-medium text-slate-700">ডিজাইন ফাইল বেছে নিন</span>
                      <span className="text-xs text-slate-500">সর্বোচ্চ ৩ MB</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={handleCustomDesignUpload}
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">টিমের / স্পন্সরের নাম</label>
                <input
                  type="text"
                  maxLength={40}
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="যেমন: Dhaka Strikers"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">টিম লোগো আপলোড (ঐচ্ছিক)</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-emerald-700" />
                    {logoDataUrl ? 'লোগো পরিবর্তন করুন' : 'লোগো আপলোড করুন'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={handleLogoUpload}
                    />
                  </label>
                  {logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoDataUrl('')}
                      className="p-2.5 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label="লোগো মুছুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Collar, Sleeve, Fabric, Print & Colors */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <h3 className="text-base font-bold text-slate-900">২. জার্সির ক্যাটাগরি ও ডিটেইলস</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">গলার ধরন (Collar)</label>
                <div className="grid grid-cols-2 gap-2">
                  {COLLAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCollarType(opt.id)}
                      className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                        collarType === opt.id
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-900 font-semibold'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="truncate">{opt.labelBn}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {opt.priceAdd > 0 ? `+${formatBdt(opt.priceAdd)}` : 'স্ট্যান্ডার্ড'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">হাতার ধরন (Sleeve)</label>
                <div className="grid grid-cols-1 gap-2">
                  {SLEEVE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSleeveType(opt.id)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                        sleeveType === opt.id
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-900 font-semibold'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>{opt.labelBn}</span>
                      <span className="font-mono text-slate-500">
                        {opt.priceAdd > 0
                          ? `+${formatBdt(opt.priceAdd)}`
                          : opt.priceAdd < 0
                            ? formatBdt(opt.priceAdd)
                            : 'স্ট্যান্ডার্ড'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">কাপড়ের মান (Fabric)</label>
                <select
                  value={fabricType}
                  onChange={(e) => setFabricType(e.target.value as FabricType)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                >
                  {FABRIC_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.labelBn} {f.priceAdd > 0 ? `(+${formatBdt(f.priceAdd)})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">প্রিন্টিং পদ্ধতি</label>
                <select
                  value={printMethod}
                  onChange={(e) => setPrintMethod(e.target.value as PrintMethod)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                >
                  {PRINT_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.labelBn} {p.priceAdd > 0 ? `(+${formatBdt(p.priceAdd)})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Color Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">প্রধান রং</label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={`p-${c}`}
                      type="button"
                      onClick={() => setPrimaryColor(c)}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        primaryColor === c ? 'ring-2 ring-emerald-700 ring-offset-2 border-slate-400' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`প্রধান রং ${c}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border-0 p-0 bg-transparent"
                    aria-label="কাস্টম প্রধান রং"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">স্ট্রাইপ / কলার রং</label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={`s-${c}`}
                      type="button"
                      onClick={() => setSecondaryColor(c)}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        secondaryColor === c ? 'ring-2 ring-emerald-700 ring-offset-2 border-slate-400' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`স্ট্রাইপ রং ${c}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border-0 p-0 bg-transparent"
                    aria-label="কাস্টম স্ট্রাইপ রং"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">বর্ডার / অ্যাকসেন্ট</label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_SWATCHES.slice(0, 6).map((c) => (
                    <button
                      key={`a-${c}`}
                      type="button"
                      onClick={() => setAccentColor(c)}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        accentColor === c ? 'ring-2 ring-emerald-700 ring-offset-2 border-slate-400' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`অ্যাকসেন্ট রং ${c}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Size Breakdown & Player Roster */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">৩. সাইজ ও পরিমাণ</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  প্রতিটি সাইজে কত পিস লাগবে লিখুন (মোট কমপক্ষে {minQty} পিস)
                </p>
              </div>
              <span
                className={`text-xs font-mono font-bold tabular-nums ${
                  meetsMoq ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                মোট: {totalQuantity} পিস
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {JERSEY_SIZES.map((sz) => (
                <div key={sz} className="border border-slate-200 rounded-xl p-2.5 text-center bg-slate-50/60">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">{sz}</label>
                  <input
                    type="number"
                    min={0}
                    max={2000}
                    value={sizeBreakdown[sz] ?? 0}
                    onChange={(e) => handleSizeChange(sz, Number(e.target.value))}
                    className="w-full py-1.5 text-center font-mono text-sm font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 tabular-nums"
                  />
                </div>
              ))}
            </div>

            {/* Optional Player Name/Number Roster */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowRoster((v) => !v)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  {showRoster ? 'খেলোয়াড় তালিকা লুকান' : '+ খেলোয়াড়দের নাম ও জার্সি নম্বর যুক্ত করুন (ঐচ্ছিক)'}
                </button>
                <button
                  type="button"
                  onClick={addPlayerRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  রো যোগ করুন
                </button>
              </div>

              {showRoster && (
                <div className="mt-3 space-y-2">
                  {playerRoster.length === 0 && (
                    <p className="text-xs text-slate-500">
                      "রো যোগ করুন" বাটনে ক্লিক করে খেলোয়াড়দের নাম, নম্বর ও সাইজ লিখুন।
                    </p>
                  )}
                  {playerRoster.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="খেলোয়াড়ের নাম"
                        value={row.name}
                        onChange={(e) => updatePlayerRow(idx, 'name', e.target.value)}
                        className="col-span-5 px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-700"
                      />
                      <input
                        type="text"
                        placeholder="নম্বর (10)"
                        value={row.number}
                        onChange={(e) => updatePlayerRow(idx, 'number', e.target.value)}
                        className="col-span-3 px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-700"
                      />
                      <select
                        value={row.size}
                        onChange={(e) => updatePlayerRow(idx, 'size', e.target.value)}
                        className="col-span-3 px-2 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-emerald-700"
                      >
                        {JERSEY_SIZES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removePlayerRow(idx)}
                        className="col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        aria-label="মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 4. Payment Method (bKash, Nagad, DBBL, or Order Without Payment) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <h3 className="text-base font-bold text-slate-900">৪. পেমেন্ট মাধ্যম</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['bkash', 'nagad', 'dbbl', 'pay_later'] as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                    paymentMethod === method
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div>{PAYMENT_METHOD_LABELS[method].bn}</div>
                  <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                    {method === 'pay_later'
                      ? 'এখন অর্ডার করুন, কনফার্মেশনের পর পেমেন্ট করুন'
                      : 'সেন্ড মানি করে TrxID দিন'}
                  </div>
                </button>
              ))}
            </div>

            {paymentMethod !== 'pay_later' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-600">
                    {PAYMENT_METHOD_LABELS[paymentMethod].bn} মার্চেন্ট / পার্সোনাল নম্বর:
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-base text-slate-900 tabular-nums">
                      {merchantNumber}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyNumber}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedNum ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                      {copiedNum ? 'কপি হয়েছে' : 'কপি'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      আপনার পেমেন্ট নম্বর <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="tel"
                      value={paymentSenderNumber}
                      onChange={(e) => setPaymentSenderNumber(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono text-sm focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ট্রানজেকশন আইডি (TrxID) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={paymentTrxId}
                      onChange={(e) => setPaymentTrxId(e.target.value)}
                      placeholder="যেমন: AB7C90XYZ1"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono text-sm focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                অতিরিক্ত নির্দেশনা / নোট (ঐচ্ছিক)
              </label>
              <textarea
                rows={2}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="লোগোর অবস্থান, হাতা/গলার বিশেষ কোনো নির্দেশনা বা ডেলিভারির সময় লিখুন..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl bg-slate-900 hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'অর্ডার জমা হচ্ছে...'
                : customer
                  ? `অর্ডার নিশ্চিত করুন · ${formatBdt(totalAmount)}`
                  : `রেজিস্ট্রেশন / লগইন করে অর্ডার করুন · ${formatBdt(totalAmount)}`}
            </button>

            {!customer && (
              <p className="text-center text-xs text-slate-500">
                আপনি লগইন না করেই পুরো ওয়েবসাইট দেখতে ও ডিজাইন করতে পারেন। শুধুমাত্র অর্ডার জমা দেওয়ার সময় রেজিস্ট্রেশন প্রয়োজন।
              </p>
            )}
          </div>
        </div>
      </form>
    </section>
  );
};
