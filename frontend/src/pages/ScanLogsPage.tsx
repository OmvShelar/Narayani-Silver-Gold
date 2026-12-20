import React, { useEffect, useState } from 'react';
import api from '../api/client';

export const ScanLogsPage: React.FC = () => {
  const [tab, setTab] = useState<'scans' | 'ledger'>('scans');
  const [logs, setLogs] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    api.get('/scanner/logs').then((res) => setLogs(res.data.logs || []));
    api.get('/inventory/transactions').then((res) => setTransactions(res.data.transactions || []));
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Scan Audit Logs & Stock Ledger</h1>
          <p className="text-sm text-stone-500">
            Complete audit trail of meaningful scan events and inventory movements.
          </p>
        </div>
        <div className="flex bg-stone-200 p-1 rounded-lg text-xs font-semibold">
          <button
            onClick={() => setTab('scans')}
            className={`px-3 py-1.5 rounded-md ${tab === 'scans' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'}`}
          >
            Scan History ({logs.length})
          </button>
          <button
            onClick={() => setTab('ledger')}
            className={`px-3 py-1.5 rounded-md ${tab === 'ledger' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'}`}
          >
            Stock Ledger ({transactions.length})
          </button>
        </div>
      </div>

      {tab === 'scans' ? (
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-100 text-stone-600 uppercase font-semibold">
              <tr>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Scanned Code</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Operation</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {logs.map((l) => (
                <tr key={l._id}>
                  <td className="px-4 py-3 text-stone-500">{new Date(l.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono font-semibold">{l.scannedCode}</td>
                  <td className="px-4 py-3">{l.product?.name || '—'}</td>
                  <td className="px-4 py-3 uppercase text-[11px]">{l.operationType}</td>
                  <td className="px-4 py-3">{l.scannedBy?.name || '—'}</td>
                  <td className="px-4 py-3 text-stone-500 max-w-[180px] truncate">{l.deviceInfo}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        l.result === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {l.result}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-100 text-stone-600 uppercase font-semibold">
              <tr>
                <th className="px-4 py-3">Txn No</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Product / SKU</th>
                <th className="px-4 py-3">Qty Δ</th>
                <th className="px-4 py-3">Wt Δ (g)</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {transactions.map((t) => (
                <tr key={t._id}>
                  <td className="px-4 py-3 font-mono font-semibold">{t.transactionNo}</td>
                  <td className="px-4 py-3 text-stone-500">{new Date(t.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 uppercase text-[11px]">{t.type}</td>
                  <td className="px-4 py-3">
                    <div>{t.product?.name}</div>
                    <div className="font-mono text-[11px] text-stone-400">{t.inventoryItem?.pieceSku}</div>
                  </td>
                  <td className={`px-4 py-3 font-bold ${t.quantityDelta >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                    {t.quantityDelta > 0 ? `+${t.quantityDelta}` : t.quantityDelta}
                  </td>
                  <td className="px-4 py-3 font-mono">{Number(t.weightDelta).toFixed(3)}</td>
                  <td className="px-4 py-3">{t.reason}</td>
                  <td className="px-4 py-3">{t.performedBy?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
