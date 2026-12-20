import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Gem,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Printer,
  RotateCcw,
  ArrowUpFromLine,
  Lock,
} from 'lucide-react';
import api from '../api/client';
import { ScannerWidget } from '../components/ScannerWidget';

export const ScannerPage: React.FC = () => {
  const navigate = useNavigate();
  const [scannedItem, setScannedItem] = useState<any>(null);
  const [scanHistory, setScanHistory] = useState<any[]>([]);

  const handleScan = async (code: string, source: 'camera' | 'usb_hid' | 'manual') => {
    const res = await api.post('/scanner/resolve', {
      code,
      operationType: 'lookup',
      deviceInfo: `${source.toUpperCase()} - ${navigator.userAgent.slice(0, 60)}`,
    });
    const item = res.data.item;
    setScannedItem(item);
    setScanHistory((prev) => [{ code, item, time: new Date().toLocaleTimeString() }, ...prev.slice(0, 9)]);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Mobile & USB Barcode/QR Scanner</h1>
        <p className="text-sm text-stone-500">
          Scan any Narayani Silver & Gold barcode or QR tag to retrieve live authorized jewellery details.
        </p>
      </div>

      <ScannerWidget
        onScan={handleScan}
        placeholder="Scan or enter SKU (e.g., NSG-GOLD-RNG-0001-P001), Barcode or QR Token"
      />

      {scannedItem && (
        <div className="bg-white rounded-2xl border border-amber-200 shadow-md overflow-hidden">
          <div className="bg-stone-900 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-amber-400 font-mono">{scannedItem.sku}</div>
              <h2 className="text-lg font-bold text-amber-50">{scannedItem.name}</h2>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${
                scannedItem.status === 'available'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-red-500/20 text-red-300 border border-red-500/40'
              }`}
            >
              {scannedItem.status} ({scannedItem.availableQuantity} avail)
            </span>
          </div>

          <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-100">
              <div className="text-stone-500">Metal & Purity</div>
              <div className="font-bold text-stone-900 text-sm mt-0.5">
                {scannedItem.metalType} • {scannedItem.purity}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-100">
              <div className="text-stone-500">Gross / Net / Stone</div>
              <div className="font-bold text-stone-900 text-sm mt-0.5 font-mono">
                {Number(scannedItem.grossWeight).toFixed(3)}g / {Number(scannedItem.netWeight).toFixed(3)}g /{' '}
                {Number(scannedItem.stoneWeight).toFixed(3)}g
              </div>
            </div>
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-100">
              <div className="text-stone-500">Making & Wastage</div>
              <div className="font-bold text-stone-900 text-sm mt-0.5">
                ₹{Number(scannedItem.makingCharges).toLocaleString('en-IN')} ({scannedItem.wastagePercent}% wast.)
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-amber-800 font-medium">Current Selling Price</div>
              <div className="font-bold text-amber-950 text-base mt-0.5">
                ₹{Number(scannedItem.sellingPrice).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="px-5 pb-4 flex flex-wrap gap-4 text-xs text-stone-600 border-b border-stone-100">
            <span className="inline-flex items-center gap-1">
              <Gem className="w-3.5 h-3.5 text-amber-600" /> Category: {scannedItem.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-600" /> Location: {scannedItem.location}
            </span>
            {scannedItem.huid && (
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> HUID: {scannedItem.huid}
              </span>
            )}
          </div>

          {scannedItem.purchaseDetails ? (
            <div className="px-5 py-3 bg-stone-50 border-b border-stone-100 text-xs flex flex-wrap gap-4">
              <span className="inline-flex items-center gap-1 font-semibold text-stone-700">
                <Lock className="w-3.5 h-3.5 text-amber-600" /> Authorized Purchase Info:
              </span>
              <span>Cost: ₹{Number(scannedItem.purchaseDetails.purchaseCost).toLocaleString('en-IN')}</span>
              <span>Supplier: {scannedItem.purchaseDetails.supplierName || 'N/A'}</span>
              <span>Pur. Inv: {scannedItem.purchaseDetails.purchaseInvoiceNo || 'N/A'}</span>
            </div>
          ) : null}

          <div className="p-4 flex flex-wrap gap-2">
            <button
              onClick={() => navigate(`/admin/billing?code=${encodeURIComponent(scannedItem.sku)}`)}
              disabled={scannedItem.status !== 'available'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold disabled:opacity-40"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to POS Billing
            </button>
            <button
              onClick={() => navigate(`/admin/labels?item=${scannedItem.inventoryItemId}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-semibold"
            >
              <Printer className="w-4 h-4" />
              Print Label
            </button>
            <button
              onClick={() => navigate(`/admin/stock-out?code=${encodeURIComponent(scannedItem.sku)}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50"
            >
              <ArrowUpFromLine className="w-4 h-4" />
              Stock Out
            </button>
            <button
              onClick={() => navigate(`/admin/returns?code=${encodeURIComponent(scannedItem.sku)}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50"
            >
              <RotateCcw className="w-4 h-4" />
              Return / Exchange
            </button>
          </div>
        </div>
      )}

      {scanHistory.length > 0 && (
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <h3 className="text-xs font-bold uppercase text-stone-500 mb-2">Session Scan Feed</h3>
          <div className="space-y-1.5">
            {scanHistory.map((h, i) => (
              <div
                key={i}
                onClick={() => setScannedItem(h.item)}
                className="flex items-center justify-between text-xs p-2 rounded-lg hover:bg-stone-50 cursor-pointer border border-stone-100"
              >
                <div>
                  <span className="font-mono font-semibold">{h.code}</span> — {h.item.name}
                </div>
                <span className="text-stone-400">{h.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
