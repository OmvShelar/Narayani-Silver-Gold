import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpFromLine, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { ScannerWidget } from '../components/ScannerWidget';

export const StockOutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [scannedItem, setScannedItem] = useState<any>(null);
  const [type, setType] = useState('branch_transfer');
  const [reason, setReason] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [branchTo, setBranchTo] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [notes, setNotes] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const lookupItem = async (code: string) => {
    setSuccessMsg('');
    const res = await api.post('/scanner/resolve', {
      code,
      operationType: 'stock_out',
      deviceInfo: 'Stock-Out Desk',
    });
    setScannedItem(res.data.item);
    setQuantity(1);
  };

  useEffect(() => {
    const code = searchParams.get('code');
    if (code) lookupItem(code).catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedItem) return;
    try {
      const res = await api.post('/inventory/stock-out', {
        inventoryItemId: scannedItem.inventoryItemId,
        type,
        reason,
        quantity,
        branchTo,
        supplierName,
        notes,
      });
      setSuccessMsg(`Stock-out recorded: ${res.data.transaction.transactionNo}`);
      setScannedItem(null);
      setReason('');
      setNotes('');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Stock-out failed');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Scan-to-Stock-Out (Outward Ledger)</h1>
        <p className="text-sm text-stone-500">
          Scan jewellery for supplier returns, branch transfers, damaged stock, or authorized adjustments.
        </p>
      </div>

      <ScannerWidget
        compact
        onScan={lookupItem}
        placeholder="Scan barcode / QR / SKU of item leaving stock..."
      />

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-2 text-emerald-900 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          {successMsg}
        </div>
      )}

      {scannedItem && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 flex justify-between items-center">
            <div>
              <div className="font-bold text-sm text-stone-900">{scannedItem.name}</div>
              <div className="font-mono text-stone-600">
                {scannedItem.sku} • Avail: {scannedItem.availableQuantity} • Status: {scannedItem.status}
              </div>
            </div>
            <div className="font-bold text-amber-800">
              ₹{Number(scannedItem.sellingPrice).toLocaleString('en-IN')}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-stone-700">Movement Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
              >
                <option value="branch_transfer">Branch Transfer</option>
                <option value="supplier_return">Supplier Return</option>
                <option value="damaged">Damaged / Melting</option>
                <option value="adjustment">Authorized Stock Adjustment</option>
                <option value="sale">Manual Sale</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-stone-700">Quantity</label>
              <input
                type="number"
                min={1}
                max={scannedItem.availableQuantity}
                disabled={scannedItem.trackingType === 'individual'}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full mt-1 px-3 py-2 border rounded-lg disabled:bg-stone-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold text-stone-700">Required Transaction Reason *</label>
              <input
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Transfer to Pune Showroom / Hallmarking defect return"
                className="w-full mt-1 px-3 py-2 border rounded-lg"
              />
            </div>
            {type === 'branch_transfer' && (
              <div>
                <label className="font-semibold text-stone-700">Destination Branch</label>
                <input
                  value={branchTo}
                  onChange={(e) => setBranchTo(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
            )}
            {type === 'supplier_return' && (
              <div>
                <label className="font-semibold text-stone-700">Supplier Name</label>
                <input
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="font-semibold text-stone-700">Notes</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-50 font-semibold"
          >
            <ArrowUpFromLine className="w-4 h-4" />
            Record Stock Outward in Ledger
          </button>
        </form>
      )}
    </div>
  );
};
