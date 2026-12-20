import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, CheckCircle2, ShieldAlert } from 'lucide-react';
import api from '../api/client';
import { ScannerWidget } from '../components/ScannerWidget';
import { useAuth } from '../context/AuthContext';

export const ReturnsPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [scannedItem, setScannedItem] = useState<any>(null);
  const [returnsList, setReturnsList] = useState<any[]>([]);
  const [type, setType] = useState('return');
  const [condition, setCondition] = useState('good');
  const [valuationAmount, setValuationAmount] = useState<number>(0);
  const [refundMethod, setRefundMethod] = useState('credit_note');
  const [notes, setNotes] = useState('');

  const fetchReturns = () => {
    api.get('/returns').then((res) => setReturnsList(res.data.returns || []));
  };

  useEffect(() => {
    fetchReturns();
    const code = searchParams.get('code');
    if (code) handleScanReturn(code).catch(console.error);
  }, []);

  const handleScanReturn = async (code: string) => {
    const res = await api.post('/scanner/resolve', {
      code,
      operationType: 'return',
      deviceInfo: 'Returns Desk',
    });
    const item = res.data.item;
    setScannedItem(item);
    setValuationAmount(item.sellingPrice);
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedItem) return;
    try {
      await api.post('/returns', {
        inventoryItemId: scannedItem.inventoryItemId,
        scannedCode: scannedItem.sku,
        type,
        condition,
        valuationAmount,
        refundMethod,
        notes,
      });
      setScannedItem(null);
      setNotes('');
      fetchReturns();
      alert('Return logged! Item is placed in Inspection Queue (not auto-restocked).');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to log return');
    }
  };

  const handleInspect = async (id: string, decision: 'approved_restock' | 'approved_scrap' | 'rejected') => {
    try {
      await api.post(`/returns/${id}/inspect`, { decision });
      fetchReturns();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Inspection action failed');
    }
  };

  const canApprove = user?.role === 'admin' || user?.permissions?.approveReturns;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Scan-to-Return & Exchange</h1>
        <p className="text-sm text-stone-500">
          Verify sold status from the original invoice, record condition, and require inspection approval before restocking.
        </p>
      </div>

      <ScannerWidget
        compact
        onScan={handleScanReturn}
        placeholder="Scan returned jewellery barcode / QR / SKU..."
      />

      {scannedItem && (
        <form onSubmit={handleSubmitReturn} className="bg-white rounded-xl border border-amber-200 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
            <div>
              <div className="font-bold text-sm text-stone-900">{scannedItem.name}</div>
              <div className="font-mono text-stone-600">
                {scannedItem.sku} • Current Status: <span className="font-bold">{scannedItem.status}</span>
              </div>
            </div>
            {!scannedItem.soldInvoiceId && scannedItem.trackingType === 'individual' && (
              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                <ShieldAlert className="w-4 h-4" /> Not marked as sold
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="font-semibold text-stone-700">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
              >
                <option value="return">Customer Return</option>
                <option value="exchange">Jewellery Exchange</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-stone-700">Physical Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
              >
                <option value="good">Good (Resaleable)</option>
                <option value="minor_wear">Minor Wear (Polish needed)</option>
                <option value="damaged">Damaged</option>
                <option value="scrap">Old Gold/Silver Scrap</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-stone-700">Credit Valuation (₹)</label>
              <input
                type="number"
                value={valuationAmount}
                onChange={(e) => setValuationAmount(Number(e.target.value))}
                className="w-full mt-1 px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-stone-700">Refund / Adjustment</label>
              <select
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
              >
                <option value="credit_note">Credit Note</option>
                <option value="exchange_adjustment">Exchange Adjustment</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Inspection notes..."
            className="w-full px-3 py-2 border rounded-lg"
          />

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            Submit Return for Inspection
          </button>
        </form>
      )}

      {/* Inspection Queue */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 border-b font-bold text-sm text-stone-900">
          Return & Inspection Queue
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-100 text-stone-600 uppercase font-semibold">
            <tr>
              <th className="px-4 py-3">Return No</th>
              <th className="px-4 py-3">Original Invoice</th>
              <th className="px-4 py-3">Item / Condition</th>
              <th className="px-4 py-3">Credit Value</th>
              <th className="px-4 py-3">Inspection</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {returnsList.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-stone-500">
                  No return records yet.
                </td>
              </tr>
            ) : (
              returnsList.map((r) => {
                const line = r.items?.[0];
                return (
                  <tr key={r._id}>
                    <td className="px-4 py-3 font-mono font-semibold">{r.returnNo}</td>
                    <td className="px-4 py-3">
                      <div className="font-mono">{r.originalInvoiceNo}</div>
                      <div className="text-stone-500">{r.customerName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{line?.sku}</div>
                      <div className="text-stone-500 capitalize">{line?.condition?.replace('_', ' ')}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      ₹{Number(r.totalCreditAmount).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          line?.inspectionStatus === 'approved_restock'
                            ? 'bg-emerald-50 text-emerald-700'
                            : line?.inspectionStatus === 'pending'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {line?.inspectionStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {line?.inspectionStatus === 'pending' && canApprove ? (
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleInspect(r._id, 'approved_restock')}
                            className="px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            Approve Restock
                          </button>
                          <button
                            onClick={() => handleInspect(r._id, 'approved_scrap')}
                            className="px-2 py-1 rounded bg-stone-700 text-white"
                          >
                            Scrap
                          </button>
                        </div>
                      ) : line?.restocked ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Restocked
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
