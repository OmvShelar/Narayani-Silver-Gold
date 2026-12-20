import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Trash2, CheckCircle2, Printer, ShoppingBag } from 'lucide-react';
import api from '../api/client';
import { ScannerWidget } from '../components/ScannerWidget';

interface CartLine {
  inventoryItemId: string;
  sku: string;
  name: string;
  metalType: string;
  purity: string;
  trackingType: 'individual' | 'quantity';
  availableQuantity: number;
  quantity: number;
  grossWeight: number;
  netWeight: number;
  metalRatePerGram: number;
  makingCharges: number;
  wastageAmount: number;
  sellingPrice: number;
  gstPercent: number;
  discount: number;
}

export const BillingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [finalizedInvoice, setFinalizedInvoice] = useState<any>(null);

  const addScannedCodeToCart = async (code: string) => {
    const res = await api.post('/scanner/resolve', {
      code,
      operationType: 'billing',
      deviceInfo: 'POS Billing Terminal',
    });
    const item = res.data.item;

    setCart((prev) => {
      const existing = prev.find((c) => c.inventoryItemId === item.inventoryItemId);
      if (existing) {
        if (item.trackingType === 'individual') {
          throw new Error(`Piece ${item.sku} is already in the invoice!`);
        }
        if (existing.quantity + 1 > item.availableQuantity) {
          throw new Error(`Only ${item.availableQuantity} units available for ${item.sku}`);
        }
        return prev.map((c) =>
          c.inventoryItemId === item.inventoryItemId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }

      return [
        ...prev,
        {
          inventoryItemId: item.inventoryItemId,
          sku: item.sku,
          name: item.name,
          metalType: item.metalType,
          purity: item.purity,
          trackingType: item.trackingType,
          availableQuantity: item.availableQuantity,
          quantity: 1,
          grossWeight: item.grossWeight,
          netWeight: item.netWeight,
          metalRatePerGram: item.metalRatePerGram,
          makingCharges: item.makingCharges,
          wastageAmount: item.wastageAmount,
          sellingPrice: item.sellingPrice,
          gstPercent: item.gstPercent ?? 3,
          discount: 0,
        },
      ];
    });
  };

  useEffect(() => {
    const code = searchParams.get('code');
    if (code) {
      addScannedCodeToCart(code).catch((err) => {
        alert(err?.response?.data?.error || err.message);
      });
    }
  }, []);

  const updateLine = (id: string, patch: Partial<CartLine>) => {
    setCart((prev) => prev.map((c) => (c.inventoryItemId === id ? { ...c, ...patch } : c)));
  };

  const removeLine = (id: string) => {
    setCart((prev) => prev.filter((c) => c.inventoryItemId !== id));
  };

  const totals = cart.reduce(
    (acc, line) => {
      const gross = line.sellingPrice * line.quantity;
      const disc = Math.min(line.discount || 0, gross);
      const taxable = gross - disc;
      const gst = taxable * (line.gstPercent / 100);
      acc.subtotal += gross;
      acc.discount += disc;
      acc.gst += gst;
      acc.grandTotal += taxable + gst;
      return acc;
    },
    { subtotal: 0, discount: 0, gst: 0, grandTotal: 0 }
  );

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      alert('Please enter customer name');
      return;
    }
    if (cart.length === 0) {
      alert('Scan at least one jewellery item');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/billing/invoices', {
        customerName,
        customerPhone,
        customerGstin,
        paymentMethod,
        items: cart.map((c) => ({
          inventoryItemId: c.inventoryItemId,
          quantity: c.quantity,
          discount: c.discount,
        })),
      });
      setFinalizedInvoice(res.data.invoice);
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerGstin('');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Invoice checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl font-bold text-stone-900">POS Billing (Scan-to-Bill)</h1>
        <p className="text-sm text-stone-500">
          Scan any jewellery barcode or QR code to add it directly to the GST invoice.
        </p>
      </div>

      {finalizedInvoice && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-900 font-bold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Invoice Finalized: {finalizedInvoice.invoiceNo}
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold no-print"
            >
              <Printer className="w-3.5 h-3.5" /> Print Invoice
            </button>
          </div>
          <div className="text-xs text-emerald-900 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>Customer: {finalizedInvoice.customerName}</div>
            <div>Items: {finalizedInvoice.items.length}</div>
            <div>GST: ₹{Number(finalizedInvoice.totalGst).toLocaleString('en-IN')}</div>
            <div className="font-bold">
              Grand Total: ₹{Number(finalizedInvoice.grandTotal).toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 no-print">
        <div className="lg:col-span-2 space-y-4">
          <ScannerWidget
            compact
            onScan={async (code) => {
              await addScannedCodeToCart(code);
            }}
            placeholder="Scan jewellery barcode / QR to add to invoice..."
          />

          <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100 text-stone-600 uppercase font-semibold">
                <tr>
                  <th className="px-4 py-3">Item / SKU</th>
                  <th className="px-4 py-3">Wt (g)</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Discount (₹)</th>
                  <th className="px-4 py-3">GST (3%)</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {cart.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-stone-400">
                      <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      Scan a barcode or QR code above to add jewellery items.
                    </td>
                  </tr>
                ) : (
                  cart.map((line) => {
                    const gross = line.sellingPrice * line.quantity;
                    const taxable = Math.max(0, gross - (line.discount || 0));
                    const gst = taxable * (line.gstPercent / 100);
                    const total = taxable + gst;
                    return (
                      <tr key={line.inventoryItemId}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-stone-900">{line.name}</div>
                          <div className="font-mono text-[11px] text-stone-500">
                            {line.sku} ({line.purity})
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono">{Number(line.netWeight).toFixed(3)}</td>
                        <td className="px-4 py-3">
                          {line.trackingType === 'individual' ? (
                            <span className="px-2 py-1 bg-stone-100 rounded text-stone-700">1 (Piece)</span>
                          ) : (
                            <input
                              type="number"
                              min={1}
                              max={line.availableQuantity}
                              value={line.quantity}
                              onChange={(e) =>
                                updateLine(line.inventoryItemId, {
                                  quantity: Math.min(
                                    line.availableQuantity,
                                    Math.max(1, Number(e.target.value))
                                  ),
                                })
                              }
                              className="w-16 px-2 py-1 border rounded"
                            />
                          )}
                        </td>
                        <td className="px-4 py-3">₹{Number(line.sellingPrice).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={0}
                            value={line.discount}
                            onChange={(e) =>
                              updateLine(line.inventoryItemId, { discount: Number(e.target.value) || 0 })
                            }
                            className="w-20 px-2 py-1 border rounded"
                          />
                        </td>
                        <td className="px-4 py-3">₹{Math.round(gst).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 font-bold">₹{Math.round(total).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => removeLine(line.inventoryItemId)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer & Checkout Panel */}
        <form
          onSubmit={handleCheckout}
          className="bg-white rounded-xl border border-stone-200 shadow-sm p-5 space-y-4 h-fit"
        >
          <h3 className="font-bold text-stone-900 border-b pb-2">Customer & Payment</h3>
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-stone-700">Customer Name *</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Ananya Deshmukh"
                className="w-full mt-1 px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-stone-700">Phone Number</label>
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full mt-1 px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-stone-700">Customer GSTIN (Optional)</label>
              <input
                value={customerGstin}
                onChange={(e) => setCustomerGstin(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-stone-700">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer / RTGS</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
          </div>

          <div className="border-t pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span>₹{Math.round(totals.subtotal).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Discount</span>
              <span>- ₹{Math.round(totals.discount).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>GST (3%)</span>
              <span>₹{Math.round(totals.gst).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-stone-900 pt-2 border-t">
              <span>Grand Total</span>
              <span>₹{Math.round(totals.grandTotal).toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || cart.length === 0}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm disabled:opacity-40"
          >
            {submitting ? 'Finalizing Invoice...' : 'Finalize Invoice & Deduct Stock'}
          </button>
        </form>
      </div>
    </div>
  );
};
