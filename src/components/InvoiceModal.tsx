import React, { useRef, useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  COLLAR_OPTIONS,
  FABRIC_OPTIONS,
  formatBdt,
  JERSEY_SIZES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PRINT_OPTIONS,
  SLEEVE_OPTIONS,
  type OrderRecord,
  type StoreSettings,
} from '../shared/types.ts';

interface InvoiceModalProps {
  order: OrderRecord;
  settings: StoreSettings;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, settings, onClose }) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const collar = COLLAR_OPTIONS.find((x) => x.id === order.collarType)?.labelBn ?? order.collarType;
  const sleeve = SLEEVE_OPTIONS.find((x) => x.id === order.sleeveType)?.labelBn ?? order.sleeveType;
  const fabric = FABRIC_OPTIONS.find((x) => x.id === order.fabricType)?.labelBn ?? order.fabricType;
  const print = PRINT_OPTIONS.find((x) => x.id === order.printMethod)?.labelBn ?? order.printMethod;
  const orderStatus = ORDER_STATUS_LABELS[order.orderStatus]?.bn ?? order.orderStatus;
  const paymentMethod = PAYMENT_METHOD_LABELS[order.paymentMethod]?.bn ?? order.paymentMethod;
  const paymentStatus = PAYMENT_STATUS_LABELS[order.paymentStatus]?.bn ?? order.paymentStatus;

  const handleDownloadPdf = async () => {
    if (!invoiceRef.current) return;
    setDownloading(true);
    setError('');
    try {
      const canvas = await html2canvas(invoiceRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 16;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 8;
      pdf.addImage(imgData, 'PNG', 8, position, imgWidth, imgHeight);
      heightLeft -= pageHeight - 16;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight + 8;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 8, position, imgWidth, imgHeight);
        heightLeft -= pageHeight - 16;
      }

      pdf.save(`${order.orderCode}-order-invoice.pdf`);
    } catch (err) {
      console.error('PDF export error:', err);
      setError('PDF ডাউনলোড করতে সমস্যা হয়েছে। অনুগ্রহ করে প্রিন্ট অপশন ব্যবহার করে Save as PDF করুন।');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-start justify-center overflow-y-auto p-4 sm:p-6">
      <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 overflow-hidden my-6">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="text-sm font-semibold text-slate-900">
            অর্ডার ইনভয়েস ও প্রোডাকশন শিট · <span className="font-mono">{order.orderCode}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'PDF তৈরি হচ্ছে...' : 'PDF ডাউনলোড'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              প্রিন্ট
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {/* Printable A4 Sheet */}
        <div id="printable-invoice" ref={invoiceRef} className="p-8 bg-white text-slate-900 space-y-6">
          <div className="flex items-start justify-between gap-6 border-b border-slate-200 pb-5">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                {settings.brandName}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                কাস্টম স্পোর্টসওয়্যার ও জার্সি প্রোডাকশন শিট
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {settings.supportPhone} · {settings.supportEmail}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">অর্ডার কোড</div>
              <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                {order.orderCode}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                তারিখ: {new Date(order.createdAt).toLocaleDateString('bn-BD')}
              </div>
              <div className="text-xs font-semibold text-emerald-700 mt-1">
                অবস্থা: {orderStatus} · পেমেন্ট: {paymentStatus}
              </div>
            </div>
          </div>

          {/* Customer & Jersey Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5 text-sm">
              <h3 className="text-xs font-semibold text-slate-500 mb-2">কাস্টমারের তথ্য</h3>
              <p className="font-semibold text-slate-900">{order.customerSnapshot.fullName || '—'}</p>
              <p className="text-slate-600">{order.customerSnapshot.email}</p>
              <p className="text-slate-600 font-mono">{order.customerSnapshot.phone || '—'}</p>
              {Object.entries(order.customerSnapshot.customFields || {})
                .filter(([k, v]) => v && k !== 'full_name' && k !== 'phone')
                .map(([key, value]) => (
                  <p key={key} className="text-xs text-slate-600">
                    <span className="font-medium text-slate-800">{key.replace(/_/g, ' ')}:</span> {value}
                  </p>
                ))}
            </div>

            <div className="space-y-1.5 text-sm">
              <h3 className="text-xs font-semibold text-slate-500 mb-2">জার্সির বিবরণ</h3>
              <p className="font-semibold text-slate-900">{order.productName}</p>
              {order.teamName && <p className="text-slate-700">টিম নাম: {order.teamName}</p>}
              <p className="text-xs text-slate-600">গলা/কলার: {collar}</p>
              <p className="text-xs text-slate-600">হাতা: {sleeve}</p>
              <p className="text-xs text-slate-600">কাপড়: {fabric}</p>
              <p className="text-xs text-slate-600">প্রিন্ট: {print}</p>
              <div className="flex items-center gap-2 pt-1">
                <span className="text-xs text-slate-600">রং:</span>
                <span
                  className="inline-block w-4 h-4 rounded border border-slate-300"
                  style={{ backgroundColor: order.primaryColor }}
                  title={order.primaryColor}
                />
                <span
                  className="inline-block w-4 h-4 rounded border border-slate-300"
                  style={{ backgroundColor: order.secondaryColor }}
                  title={order.secondaryColor}
                />
                <span
                  className="inline-block w-4 h-4 rounded border border-slate-300"
                  style={{ backgroundColor: order.accentColor }}
                  title={order.accentColor}
                />
              </div>
            </div>
          </div>

          {/* Attached Logo & Custom Design Preview */}
          {(order.logoDataUrl || order.customDesignDataUrl) && (
            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-xs font-semibold text-slate-500 mb-3">আপলোডকৃত লোগো ও ডিজাইন</h3>
              <div className="flex flex-wrap gap-6">
                {order.logoDataUrl && (
                  <div className="space-y-1.5">
                    <div className="w-28 h-28 border border-slate-200 rounded-lg p-2 flex items-center justify-center bg-slate-50">
                      <img
                        src={order.logoDataUrl}
                        alt="টিম লোগো"
                        className="max-w-full max-h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 text-center">টিম লোগো</p>
                  </div>
                )}
                {order.customDesignDataUrl && (
                  <div className="space-y-1.5">
                    <div className="w-40 h-28 border border-slate-200 rounded-lg p-2 flex items-center justify-center bg-slate-50">
                      <img
                        src={order.customDesignDataUrl}
                        alt="কাস্টম ডিজাইন"
                        className="max-w-full max-h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 text-center">কাস্টম জার্সি ডিজাইন</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Size Breakdown Table */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-xs font-semibold text-slate-500 mb-3">সাইজ অনুযায়ী পরিমাণ</h3>
            <div className="grid grid-cols-7 border border-slate-200 rounded-lg overflow-hidden text-center text-sm">
              {JERSEY_SIZES.map((sz) => (
                <div key={sz} className="border-r border-slate-200 last:border-r-0">
                  <div className="bg-slate-50 py-1.5 text-xs font-semibold text-slate-600">{sz}</div>
                  <div className="py-2 font-mono font-semibold tabular-nums">
                    {order.sizeBreakdown?.[sz] ?? 0}
                  </div>
                </div>
              ))}
              <div>
                <div className="bg-emerald-50 py-1.5 text-xs font-semibold text-emerald-800">মোট</div>
                <div className="py-2 font-mono font-bold text-emerald-800 tabular-nums">
                  {order.totalQuantity}
                </div>
              </div>
            </div>
          </div>

          {/* Player Roster if any */}
          {order.playerRoster && order.playerRoster.length > 0 && (
            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-xs font-semibold text-slate-500 mb-3">খেলোয়াড়দের নাম ও নম্বর তালিকা</h3>
              <table className="w-full text-sm border border-slate-200">
                <thead className="bg-slate-50 text-xs text-slate-600">
                  <tr>
                    <th className="py-2 px-3 text-left border-b border-slate-200">#</th>
                    <th className="py-2 px-3 text-left border-b border-slate-200">নাম</th>
                    <th className="py-2 px-3 text-center border-b border-slate-200">জার্সি নম্বর</th>
                    <th className="py-2 px-3 text-center border-b border-slate-200">সাইজ</th>
                  </tr>
                </thead>
                <tbody>
                  {order.playerRoster.map((p, idx) => (
                    <tr key={idx} className="border-b border-slate-100 last:border-b-0">
                      <td className="py-1.5 px-3 font-mono text-xs text-slate-500">{idx + 1}</td>
                      <td className="py-1.5 px-3 font-medium">{p.name || '—'}</td>
                      <td className="py-1.5 px-3 text-center font-mono font-semibold">{p.number || '—'}</td>
                      <td className="py-1.5 px-3 text-center font-mono">{p.size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Payment & Pricing Summary */}
          <div className="border-t border-slate-200 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-6 items-end">
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">পেমেন্ট তথ্য</p>
              <p>মাধ্যম: {paymentMethod}</p>
              {order.paymentSenderNumber && <p className="font-mono">প্রেরক নম্বর: {order.paymentSenderNumber}</p>}
              {order.paymentTrxId && <p className="font-mono">TrxID: {order.paymentTrxId}</p>}
              {order.customerNote && (
                <p className="pt-2 text-slate-700">
                  <span className="font-semibold">কাস্টমার নোট:</span> {order.customerNote}
                </p>
              )}
              {order.adminNote && (
                <p className="pt-1 text-emerald-800">
                  <span className="font-semibold">এডমিন নোট:</span> {order.adminNote}
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>প্রতি পিস মূল্য</span>
                <span className="font-mono tabular-nums">{formatBdt(order.unitPrice)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>সাবটোটাল ({order.totalQuantity} পিস)</span>
                <span className="font-mono tabular-nums">{formatBdt(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>ডেলিভারি চার্জ</span>
                <span className="font-mono tabular-nums">{formatBdt(order.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-2">
                <span>সর্বমোট</span>
                <span className="font-mono tabular-nums">{formatBdt(order.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
