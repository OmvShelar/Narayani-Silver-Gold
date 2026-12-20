import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Printer, RefreshCw, CheckSquare, Square } from 'lucide-react';
import api from '../api/client';

export const LabelsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [copies, setCopies] = useState(1);
  const [previewLabels, setPreviewLabels] = useState<any[]>([]);
  const [downloading, setDownloading] = useState(false);

  const [fields, setFields] = useState({
    branding: true,
    productName: true,
    sku: true,
    barcode: true,
    qrCode: true,
    purity: true,
    weight: true,
    sellingPrice: true,
    huid: true,
  });

  useEffect(() => {
    Promise.all([api.get('/inventory/items'), api.get('/barcodes/templates')]).then(
      ([itemsRes, tplRes]) => {
        const fetchedItems = itemsRes.data.items || [];
        setItems(fetchedItems);
        const tpls = tplRes.data.templates || [];
        setTemplates(tpls);
        const def = tpls.find((t: any) => t.isDefault) || tpls[0];
        if (def) {
          setSelectedTemplateId(def._id);
          setFields(def.fields);
        }

        const preselect = searchParams.get('item');
        if (preselect) {
          setSelectedIds([preselect]);
        } else if (fetchedItems.length > 0) {
          setSelectedIds([fetchedItems[0]._id]);
        }
      }
    );
  }, []);

  useEffect(() => {
    if (selectedIds.length === 0) {
      setPreviewLabels([]);
      return;
    }
    // Load preview for first 4 selected items
    Promise.all(
      selectedIds.slice(0, 4).map((id) =>
        api
          .get(`/barcodes/${id}/label`)
          .then((r) => r.data.labels?.[0])
          .catch(() => null)
      )
    ).then((res) => setPreviewLabels(res.filter(Boolean)));
  }, [selectedIds]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedIds.length === items.length) setSelectedIds([]);
    else setSelectedIds(items.map((i) => i._id));
  };

  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    const tpl = templates.find((t) => t._id === id);
    if (tpl) setFields(tpl.fields);
  };

  const handleDownloadPdf = async () => {
    if (selectedIds.length === 0) return;
    setDownloading(true);
    try {
      const tpl = templates.find((t) => t._id === selectedTemplateId);
      const res = await api.post(
        '/barcodes/print',
        {
          inventoryItemIds: selectedIds,
          customTemplate: {
            widthMm: tpl?.widthMm || 60,
            heightMm: tpl?.heightMm || 35,
            fields,
          },
          copies,
        },
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'narayani-jewellery-labels.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to generate PDF labels');
    } finally {
      setDownloading(false);
    }
  };

  const handleRegenerateFormat = async (itemId: string, format: 'CODE128' | 'EAN13') => {
    try {
      await api.post('/barcodes/generate', {
        inventoryItemId: itemId,
        barcodeFormat: format,
        regenerate: true,
      });
      const res = await api.get('/inventory/items');
      setItems(res.data.items);
      // refresh preview
      const lbl = await api.get(`/barcodes/${itemId}/label`);
      setPreviewLabels((prev) =>
        prev.map((p) => (p.inventoryItemId === itemId ? lbl.data.labels[0] : p))
      );
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to regenerate barcode');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Printable Barcode & QR Labels</h1>
          <p className="text-sm text-stone-500">
            Configure thermal tag sizes, select multiple pieces, and export print-ready PDF labels.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            disabled={previewLabels.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50 disabled:opacity-40"
          >
            <Printer className="w-4 h-4" />
            Browser / Thermal Print
          </button>
          <button
            onClick={handleDownloadPdf}
            disabled={selectedIds.length === 0 || downloading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Generating PDF...' : `Download PDF (${selectedIds.length})`}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Selection Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden no-print">
          <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between">
            <button
              onClick={selectAll}
              className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700"
            >
              {selectedIds.length === items.length && items.length > 0 ? (
                <CheckSquare className="w-4 h-4 text-amber-600" />
              ) : (
                <Square className="w-4 h-4 text-stone-400" />
              )}
              Select All ({selectedIds.length} / {items.length})
            </button>
            <div className="flex items-center gap-2 text-xs">
              <span>Copies per item:</span>
              <input
                type="number"
                min={1}
                max={20}
                value={copies}
                onChange={(e) => setCopies(Math.max(1, Number(e.target.value)))}
                className="w-16 px-2 py-1 border rounded"
              />
            </div>
          </div>

          <div className="max-h-[480px] overflow-y-auto divide-y divide-stone-100">
            {items.map((item) => {
              const checked = selectedIds.includes(item._id);
              return (
                <div
                  key={item._id}
                  className={`px-4 py-3 flex items-center justify-between text-xs hover:bg-stone-50 ${
                    checked ? 'bg-amber-50/50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 cursor-pointer" onClick={() => toggleSelect(item._id)}>
                    <input type="checkbox" checked={checked} onChange={() => {}} className="rounded" />
                    <div>
                      <div className="font-semibold text-stone-900">{item.product?.name}</div>
                      <div className="font-mono text-[11px] text-stone-500">
                        {item.pieceSku} • {item.barcodeFormat}: {item.barcodeValue}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        handleRegenerateFormat(
                          item._id,
                          item.barcodeFormat === 'CODE128' ? 'EAN13' : 'CODE128'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-stone-200 text-[11px] text-stone-600 hover:bg-stone-100"
                      title="Switch Code 128 / EAN-13 without changing SKU"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {item.barcodeFormat === 'CODE128' ? 'Use EAN-13' : 'Use Code 128'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Template Config & Live Label Preview */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-3 no-print">
            <h3 className="font-bold text-sm text-stone-900">Label Dimensions & Fields</h3>
            <div>
              <label className="text-xs font-semibold text-stone-600">Label Size Preset</label>
              <select
                value={selectedTemplateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="w-full mt-1 px-3 py-2 text-xs border rounded-lg bg-white"
              >
                {templates.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              {Object.entries(fields).map(([key, val]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={(e) => setFields({ ...fields, [key]: e.target.checked })}
                  />
                  <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-stone-900 no-print">Live Label Preview</h3>
            {previewLabels.length === 0 ? (
              <div className="text-xs text-stone-400">Select items to preview labels.</div>
            ) : (
              <div className="space-y-3">
                {previewLabels.map((lbl) => (
                  <div
                    key={lbl.inventoryItemId}
                    className="border border-stone-300 rounded-lg p-3 bg-white text-[11px] space-y-1.5 shadow-xs"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0 flex-1">
                        {fields.branding && (
                          <div className="font-bold text-[10px] text-amber-800 tracking-wider">
                            NARAYANI SILVER & GOLD
                          </div>
                        )}
                        {fields.productName && (
                          <div className="font-bold text-stone-900 truncate">{lbl.productName}</div>
                        )}
                        {fields.sku && <div className="font-mono text-stone-600">{lbl.sku}</div>}
                        <div className="font-semibold text-stone-800">
                          {fields.purity && lbl.purity}{' '}
                          {fields.weight && `| GW:${Number(lbl.grossWeight).toFixed(3)}g NW:${Number(lbl.netWeight).toFixed(3)}g`}
                        </div>
                        {fields.huid && lbl.huid && (
                          <div className="text-[10px] text-stone-500">HUID: {lbl.huid}</div>
                        )}
                        {fields.sellingPrice && (
                          <div className="font-bold text-emerald-800">
                            MRP: ₹{Number(lbl.sellingPrice).toLocaleString('en-IN')}
                          </div>
                        )}
                      </div>
                      {fields.qrCode && (
                        <img src={lbl.qrDataUrl} alt="QR" className="w-14 h-14 shrink-0" />
                      )}
                    </div>
                    {fields.barcode && (
                      <div className="pt-1 flex justify-center border-t border-stone-100">
                        <img src={lbl.barcodeDataUrl} alt="Barcode" className="max-h-12" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
