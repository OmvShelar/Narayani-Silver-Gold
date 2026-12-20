import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Gem,
  IndianRupee,
  ScanLine,
  ShoppingBag,
  Printer,
  RotateCcw,
  PackageCheck,
} from 'lucide-react';
import api from '../api/client';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/summary')
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-stone-500 text-sm">Loading ERP dashboard...</div>;
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Narayani Silver & Gold ERP</h1>
          <p className="text-sm text-stone-500">
            Real-time jewellery inventory, barcode/QR identification & POS overview
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/scanner"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold"
          >
            <ScanLine className="w-4 h-4" />
            Open Scanner
          </Link>
          <Link
            to="/admin/billing"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-50 text-sm font-semibold"
          >
            <ShoppingBag className="w-4 h-4" />
            POS Billing
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase">
            <span>Stock Value (MRP)</span>
            <IndianRupee className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-stone-900 mt-2">
            ₹{(stats.totalInventoryValue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-stone-500 mt-1">
            {stats.totalAvailableUnits || 0} available units across {stats.totalProducts || 0} SKUs
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase">
            <span>Gold & Silver Net Wt</span>
            <Gem className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-stone-900 mt-2">
            {stats.goldWeightGrams || 0} g <span className="text-xs font-normal text-amber-700">Gold</span>
          </div>
          <div className="text-xs text-stone-600 mt-1">
            {stats.silverWeightGrams || 0} g Silver in vault
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase">
            <span>Recent Sales</span>
            <PackageCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-stone-900 mt-2">
            ₹{(stats.totalSalesRevenue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-stone-500 mt-1">{stats.soldItems || 0} items sold</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase">
            <span>Pending Return Inspections</span>
            <RotateCcw className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-stone-900 mt-2">{stats.pendingReturns || 0}</div>
          <Link to="/admin/returns" className="text-xs text-amber-700 hover:underline mt-1 inline-block">
            Review inspection queue →
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/admin/labels"
          className="bg-white p-4 rounded-xl border border-stone-200 hover:border-amber-400 transition-colors flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <div className="font-semibold text-sm text-stone-900">Print Barcode & QR Labels</div>
            <div className="text-xs text-stone-500">Thermal tags, bulk PDF & reprints</div>
          </div>
        </Link>

        <Link
          to="/admin/stock-in"
          className="bg-white p-4 rounded-xl border border-stone-200 hover:border-amber-400 transition-colors flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <ScanLine className="w-5 h-5" />
          </div>
          <div>
            <div className="font-semibold text-sm text-stone-900">Scan-to-Stock-In</div>
            <div className="text-xs text-stone-500">Receive stock & auto-tag new pieces</div>
          </div>
        </Link>

        <Link
          to="/admin/scan-logs"
          className="bg-white p-4 rounded-xl border border-stone-200 hover:border-amber-400 transition-colors flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center">
            <Gem className="w-5 h-5" />
          </div>
          <div>
            <div className="font-semibold text-sm text-stone-900">Scan History & Audit</div>
            <div className="text-xs text-stone-500">Track every barcode/QR operation</div>
          </div>
        </Link>
      </div>

      {/* Recent Scans & Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-200 font-semibold text-sm text-stone-900">
            Recent Scan Activity
          </div>
          <div className="divide-y divide-stone-100">
            {(data?.recentScans || []).length === 0 ? (
              <div className="p-5 text-xs text-stone-500">No scans recorded yet.</div>
            ) : (
              data.recentScans.map((s: any) => (
                <div key={s._id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-semibold text-stone-800">{s.scannedCode}</span>
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 uppercase text-[10px]">
                      {s.operationType}
                    </span>
                    <div className="text-stone-500 text-[11px] mt-0.5">
                      {s.scannedBy?.name || 'Staff'} • {new Date(s.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      s.result === 'success'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {s.result}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-200 font-semibold text-sm text-stone-900">
            Recent POS Invoices
          </div>
          <div className="divide-y divide-stone-100">
            {(data?.recentInvoices || []).length === 0 ? (
              <div className="p-5 text-xs text-stone-500">No invoices finalized yet.</div>
            ) : (
              data.recentInvoices.map((inv: any) => (
                <div key={inv._id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono font-semibold text-stone-900">{inv.invoiceNo}</div>
                    <div className="text-stone-500 text-[11px]">
                      {inv.customerName} • {inv.items?.length || 0} item(s)
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-stone-900">
                      ₹{Number(inv.grandTotal).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] text-emerald-700 uppercase">{inv.paymentMethod}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
