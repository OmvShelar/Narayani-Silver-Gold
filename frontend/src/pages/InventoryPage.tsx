import React, { useEffect, useState } from 'react';
import { Plus, QrCode, Search, RefreshCw, X } from 'lucide-react';
import api from '../api/client';

export const InventoryPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [labelPreview, setLabelPreview] = useState<any>(null);

  const [form, setForm] = useState({
    name: '',
    category: 'Ring',
    metalType: 'Gold',
    purity: '22K',
    trackingType: 'individual',
    defaultGrossWeight: 5.2,
    defaultNetWeight: 5.0,
    defaultStoneWeight: 0.2,
    metalRatePerGram: 7150,
    makingChargesType: 'per_gram',
    makingChargesValue: 650,
    wastagePercent: 2.5,
    gstPercent: 3,
    initialQuantity: 1,
    purchaseCost: 34000,
    supplierName: '',
    location: 'Main Vault - Tray A',
    huid: '',
    barcodeFormat: 'CODE128',
  });

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/items', {
        params: { search: search || undefined, status: statusFilter || undefined },
      });
      setItems(res.data.items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [statusFilter]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/products', form);
      setShowCreateModal(false);
      fetchItems();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to create product');
    }
  };

  const openLabelModal = async (inventoryItemId: string) => {
    try {
      const res = await api.get(`/barcodes/${inventoryItemId}/label`);
      setLabelPreview(res.data.labels?.[0] || null);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Could not load barcode/QR');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Jewellery Inventory & Unique IDs</h1>
          <p className="text-sm text-stone-500">
            Every physical piece or lot has a unique SKU, Code 128/EAN-13 barcode, and opaque QR code.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          New Jewellery Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 bg-white p-3 rounded-xl border border-stone-200">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchItems()}
            placeholder="Search SKU, Internal Ref, HUID..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-sm border border-stone-300 rounded-lg px-3 py-2 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="sold">Sold</option>
          <option value="returned_pending_inspection">Pending Inspection</option>
          <option value="damaged">Damaged</option>
          <option value="transferred">Transferred</option>
        </select>
        <button
          onClick={fetchItems}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-900 text-white text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-100 text-stone-600 uppercase font-semibold">
            <tr>
              <th className="px-4 py-3">SKU / Ref</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Metal & Purity</th>
              <th className="px-4 py-3">Weights (g)</th>
              <th className="px-4 py-3">Selling Price</th>
              <th className="px-4 py-3">Qty / Track</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Codes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-stone-500">
                  Loading inventory...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-stone-500">
                  No jewellery items found.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item._id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-stone-900">{item.pieceSku}</div>
                    <div className="text-[11px] text-stone-400">{item.internalRef}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-stone-900">{item.product?.name}</div>
                    <div className="text-[11px] text-stone-500">
                      {item.location} {item.huid ? `• HUID: ${item.huid}` : ''}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium">{item.product?.metalType}</span> ({item.purity})
                  </td>
                  <td className="px-4 py-3 font-mono">
                    GW: {Number(item.grossWeight).toFixed(3)}
                    <br />
                    NW: {Number(item.netWeight).toFixed(3)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-stone-900">
                    ₹{Number(item.sellingPrice).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <div>
                      {item.availableQuantity} / {item.quantity}
                    </div>
                    <div className="text-[10px] uppercase text-stone-400">{item.trackingType}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        item.status === 'available'
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.status === 'sold'
                          ? 'bg-stone-200 text-stone-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => openLabelModal(item._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 font-medium"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      View IDs
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Barcode & QR Modal */}
      {labelPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-stone-900">Unique Jewellery Identification</h3>
              <button onClick={() => setLabelPreview(null)} className="p-1 rounded hover:bg-stone-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-center space-y-3">
              <div className="text-sm font-bold text-stone-900">{labelPreview.productName}</div>
              <div className="text-xs font-mono text-stone-600">
                SKU: {labelPreview.sku} • {labelPreview.purity} • NW: {labelPreview.netWeight}g
              </div>
              <div className="p-3 border rounded-xl bg-stone-50 flex flex-col items-center gap-3">
                <img src={labelPreview.barcodeDataUrl} alt="Barcode" className="max-h-20" />
                <div className="text-[11px] font-mono text-stone-500">
                  {labelPreview.barcodeFormat}: {labelPreview.barcodeValue}
                </div>
                <img src={labelPreview.qrDataUrl} alt="QR Code" className="w-28 h-28" />
                <div className="text-[11px] font-mono text-stone-500">
                  Opaque QR Token: {labelPreview.qrToken}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Product Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-lg text-stone-900">
                Create Jewellery Product (Auto-generates SKU, Barcode & QR)
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1 rounded hover:bg-stone-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-semibold text-stone-700">Product Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., 22K Gold Temple Bangle"
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700">Metal Type</label>
                <select
                  value={form.metalType}
                  onChange={(e) => setForm({ ...form, metalType: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
                >
                  <option>Gold</option>
                  <option>Silver</option>
                  <option>Platinum</option>
                  <option>Diamond</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-stone-700">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
                >
                  {['Ring', 'Chain', 'Necklace', 'Bangle', 'Bracelet', 'Earring', 'Pendant', 'Coin', 'Anklet', 'Other'].map(
                    (c) => (
                      <option key={c}>{c}</option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="font-semibold text-stone-700">Purity</label>
                <input
                  required
                  value={form.purity}
                  onChange={(e) => setForm({ ...form, purity: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700">Tracking Mode</label>
                <select
                  value={form.trackingType}
                  onChange={(e) => setForm({ ...form, trackingType: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
                >
                  <option value="individual">Individual Piece Tracking</option>
                  <option value="quantity">Quantity / Batch Tracking</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-stone-700">Gross Weight (g)</label>
                <input
                  type="number"
                  step="0.001"
                  value={form.defaultGrossWeight}
                  onChange={(e) => setForm({ ...form, defaultGrossWeight: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700">Net Weight (g)</label>
                <input
                  type="number"
                  step="0.001"
                  value={form.defaultNetWeight}
                  onChange={(e) => setForm({ ...form, defaultNetWeight: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700">Metal Rate / g (₹)</label>
                <input
                  type="number"
                  value={form.metalRatePerGram}
                  onChange={(e) => setForm({ ...form, metalRatePerGram: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700">Making Charges (₹/g)</label>
                <input
                  type="number"
                  value={form.makingChargesValue}
                  onChange={(e) => setForm({ ...form, makingChargesValue: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700">Initial Quantity / Pieces</label>
                <input
                  type="number"
                  min={1}
                  value={form.initialQuantity}
                  onChange={(e) => setForm({ ...form, initialQuantity: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700">Barcode Format</label>
                <select
                  value={form.barcodeFormat}
                  onChange={(e) => setForm({ ...form, barcodeFormat: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
                >
                  <option value="CODE128">Code 128 (Default)</option>
                  <option value="EAN13">EAN-13</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-stone-700">HUID (Optional)</label>
                <input
                  value={form.huid}
                  onChange={(e) => setForm({ ...form, huid: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-stone-700">Vault / Tray Location</label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold"
                >
                  Create & Generate Barcodes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
