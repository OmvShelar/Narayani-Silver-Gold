import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownToLine, CheckCircle2, Printer } from 'lucide-react';
import api from '../api/client';
import { ScannerWidget } from '../components/ScannerWidget';

export const StockInPage: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [matchedItemId, setMatchedItemId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [grossWeight, setGrossWeight] = useState<number>(5.0);
  const [netWeight, setNetWeight] = useState<number>(5.0);
  const [purchaseCost, setPurchaseCost] = useState<number>(0);
  const [supplierName, setSupplierName] = useState('');
  const [purchaseInvoiceNo, setPurchaseInvoiceNo] = useState('');
  const [location, setLocation] = useState('Main Vault - Tray A');
  const [huid, setHuid] = useState('');
  const [createdResult, setCreatedResult] = useState<any>(null);

  useEffect(() => {
    api.get('/products').then((res) => {
      const prods = res.data.products || [];
      setProducts(prods);
      if (prods.length > 0) {
        setSelectedProductId(prods[0]._id);
        setGrossWeight(prods[0].defaultGrossWeight);
        setNetWeight(prods[0].defaultNetWeight);
      }
    });
  }, []);

  const handleScanExisting = async (code: string) => {
    const res = await api.post('/scanner/resolve', {
      code,
      operationType: 'stock_in',
      deviceInfo: 'Stock-In Desk',
    });
    const item = res.data.item;
    setSelectedProductId(item.productId);
    setMatchedItemId(item.trackingType === 'quantity' ? item.inventoryItemId : '');
    setGrossWeight(item.grossWeight);
    setNetWeight(item.netWeight);
    setLocation(item.location || 'Main Vault - Tray A');
  };

  const handleProductSelect = (id: string) => {
    setSelectedProductId(id);
    setMatchedItemId('');
    const p = products.find((x) => x._id === id);
    if (p) {
      setGrossWeight(p.defaultGrossWeight);
      setNetWeight(p.defaultNetWeight);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/inventory/stock-in', {
        productId: selectedProductId,
        inventoryItemId: matchedItemId || undefined,
        quantity,
        grossWeight,
        netWeight,
        purchaseCost,
        supplierName,
        purchaseInvoiceNo,
        location,
        huid,
      });
      setCreatedResult(res.data);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Stock-in failed');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Scan-to-Stock-In (Inward Register)</h1>
        <p className="text-sm text-stone-500">
          Scan an existing product barcode to receive stock or register newly arrived individual pieces with auto-generated barcodes.
        </p>
      </div>

      <ScannerWidget
        compact
        onScan={handleScanExisting}
        placeholder="Scan existing product barcode / SKU to prefill..."
      />

      {createdResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-900 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Stock inward recorded & barcodes generated!
          </div>
          {createdResult.created?.[0]?.item?._id && (
            <button
              onClick={() => navigate(`/admin/labels?item=${createdResult.created[0].item._id}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" /> Print New Label Now
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="sm:col-span-2">
          <label className="font-semibold text-stone-700">Jewellery Product *</label>
          <select
            value={selectedProductId}
            onChange={(e) => handleProductSelect(e.target.value)}
            className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
          >
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.baseSku} — {p.name} ({p.purity} {p.metalType}, {p.trackingType})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-semibold text-stone-700">Quantity / Pieces *</label>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-stone-700">Purchase Cost per Unit (₹)</label>
          <input
            type="number"
            min={0}
            value={purchaseCost}
            onChange={(e) => setPurchaseCost(Number(e.target.value))}
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-stone-700">Received Gross Weight (g)</label>
          <input
            type="number"
            step="0.001"
            value={grossWeight}
            onChange={(e) => setGrossWeight(Number(e.target.value))}
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-stone-700">Received Net Weight (g)</label>
          <input
            type="number"
            step="0.001"
            value={netWeight}
            onChange={(e) => setNetWeight(Number(e.target.value))}
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-stone-700">Supplier Name</label>
          <input
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            placeholder="e.g., Rajkot Gold Artisans"
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-stone-700">Purchase Invoice No.</label>
          <input
            value={purchaseInvoiceNo}
            onChange={(e) => setPurchaseInvoiceNo(e.target.value)}
            placeholder="e.g., PUR-2026-089"
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-stone-700">Vault / Tray Location</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-stone-700">HUID (Optional)</label>
          <input
            value={huid}
            onChange={(e) => setHuid(e.target.value)}
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div className="sm:col-span-2 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold"
          >
            <ArrowDownToLine className="w-4 h-4" />
            Confirm Stock Inward & Generate Barcodes
          </button>
        </div>
      </form>
    </div>
  );
};
