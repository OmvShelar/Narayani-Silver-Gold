import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Gem,
  Search,
  ShieldCheck,
  Sparkles,
  LogIn,
  LayoutDashboard,
  X,
  Scale,
  Award,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

interface CatalogItem {
  id: string;
  productId: string;
  sku: string;
  name: string;
  category: string;
  metalType: string;
  purity: string;
  grossWeight: number;
  netWeight: number;
  stoneWeight: number;
  metalRatePerGram: number;
  makingCharges: number;
  sellingPrice: number;
  gstPercent: number;
  availableQuantity: number;
  inStock: boolean;
  hasHuid: boolean;
  images: string[];
  description: string;
}

const METAL_TABS = ['All', 'Gold', 'Silver', 'Platinum', 'Diamond'];
const CATEGORIES = [
  'All',
  'Ring',
  'Chain',
  'Necklace',
  'Bangle',
  'Bracelet',
  'Earring',
  'Pendant',
  'Coin',
  'Anklet',
];

export const StorefrontPage: React.FC = () => {
  const { token } = useAuth();
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [rates, setRates] = useState<{ label: string; ratePerGram: number }[]>([]);
  const [metalFilter, setMetalFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const res = await api.get('/public/catalog', {
        params: {
          metalType: metalFilter !== 'All' ? metalFilter : undefined,
          category: categoryFilter !== 'All' ? categoryFilter : undefined,
          search: search.trim() || undefined,
        },
      });
      setCatalog(res.data.catalog || []);
      if (res.data.rates?.length) {
        setRates(res.data.rates);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, [metalFilter, categoryFilter]);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900">
      {/* Live Metal Rates Ticker */}
      {rates.length > 0 && (
        <div className="bg-stone-950 text-amber-200 text-[11px] py-1.5 px-4 border-b border-amber-500/20">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-1">
            <span className="font-semibold uppercase tracking-wider text-amber-400">
              Today&apos;s Bullion Rates:
            </span>
            <div className="flex flex-wrap items-center justify-center gap-4">
              {rates.map((r) => (
                <span key={r.label} className="font-mono">
                  {r.label}: <strong className="text-amber-50">₹{r.ratePerGram.toLocaleString('en-IN')}/g</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Navbar */}
      <header className="bg-stone-900 text-amber-50 sticky top-0 z-40 border-b border-amber-500/20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
              <Gem className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="font-bold text-sm sm:text-base tracking-wide text-amber-50">
                NARAYANI SILVER & GOLD
              </div>
              <div className="text-[10px] text-amber-300/80 uppercase tracking-widest">
                BIS Hallmarked Jewellery
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {token ? (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Admin ERP
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Staff ERP Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-stone-900 via-stone-900 to-amber-950 text-amber-50 py-12 sm:py-16 px-4">
        <div className="max-w-7xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            100% HUID Hallmarked Gold &amp; Certified Sterling Silver
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Timeless Craftsmanship in <span className="text-amber-400">Gold &amp; Silver</span>
          </h1>
          <p className="text-sm sm:text-base text-stone-300 max-w-2xl mx-auto">
            Explore our live showroom collection across Rings, Chains, Bridal Necklaces, Bangles, and
            Pure Bullion Coins — with transparent weight, purity, and live pricing.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2 text-xs text-amber-200/90">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-400" /> BIS 916 &amp; HUID Certified
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-amber-400" /> Exact Gross &amp; Net Weight
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" /> Transparent Making Charges
            </span>
          </div>
        </div>
      </section>

      {/* Filters & Catalog */}
      <section className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Search + Metal Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {METAL_TABS.map((m) => (
              <button
                key={m}
                onClick={() => setMetalFilter(m)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                  metalFilter === m
                    ? 'bg-stone-900 text-amber-300 shadow-sm'
                    : 'bg-white border border-stone-200 text-stone-700 hover:border-amber-400'
                }`}
              >
                {m === 'All' ? 'All Metals' : m}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchCatalog()}
              placeholder="Search ring, chain, 22K, 925..."
              className="w-full pl-9 pr-16 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              onClick={fetchCatalog}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold"
            >
              Go
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-amber-500 text-stone-950 font-semibold'
                  : 'bg-stone-200/70 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="py-16 text-center text-stone-500 text-sm">
            Loading Narayani Silver &amp; Gold collection...
          </div>
        ) : catalog.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-stone-200 text-stone-500 text-sm">
            No jewellery items matched your selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {catalog.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm hover:shadow-md hover:border-amber-400 transition-all cursor-pointer overflow-hidden flex flex-col"
              >
                {/* Visual Header / Card Banner */}
                <div className="h-44 bg-gradient-to-br from-amber-50 via-stone-100 to-amber-100/70 flex flex-col items-center justify-center relative p-4">
                  <div className="w-16 h-16 rounded-2xl bg-white/80 border border-amber-200 shadow-xs flex items-center justify-center">
                    <Gem
                      className={`w-8 h-8 ${
                        item.metalType === 'Gold'
                          ? 'text-amber-600'
                          : item.metalType === 'Silver'
                          ? 'text-slate-500'
                          : 'text-amber-700'
                      }`}
                    />
                  </div>
                  <span className="mt-2 text-[11px] font-mono text-stone-500">{item.sku}</span>

                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-900 text-amber-300">
                    {item.purity} {item.metalType}
                  </span>
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      item.inStock
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {item.inStock ? `In Stock (${item.availableQuantity})` : 'Sold Out'}
                  </span>
                </div>

                {/* Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                      {item.category}
                    </div>
                    <h3 className="font-bold text-base text-stone-900 mt-0.5">{item.name}</h3>
                    <p className="text-xs text-stone-500 mt-1 line-clamp-2">{item.description}</p>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-end justify-between">
                    <div className="text-xs text-stone-600 space-y-0.5">
                      <div>
                        Gross: <span className="font-mono font-semibold">{item.grossWeight.toFixed(3)}g</span>
                      </div>
                      <div>
                        Net: <span className="font-mono font-semibold">{item.netWeight.toFixed(3)}g</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase text-stone-400">Est. Showroom Price</div>
                      <div className="text-lg font-bold text-stone-900">
                        ₹{Math.round(item.sellingPrice).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Product Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="bg-stone-900 px-5 py-4 flex items-center justify-between text-amber-50">
              <div>
                <div className="text-xs text-amber-400 font-mono">{selectedItem.sku}</div>
                <h3 className="font-bold text-lg">{selectedItem.name}</h3>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-stone-600 text-sm">{selectedItem.description}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-stone-50 border">
                  <div className="text-stone-500">Metal &amp; Purity</div>
                  <div className="font-bold text-sm text-stone-900 mt-0.5">
                    {selectedItem.metalType} ({selectedItem.purity})
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border">
                  <div className="text-stone-500">Category</div>
                  <div className="font-bold text-sm text-stone-900 mt-0.5">{selectedItem.category}</div>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border">
                  <div className="text-stone-500">Gross / Net / Stone Wt</div>
                  <div className="font-bold font-mono text-stone-900 mt-0.5">
                    {selectedItem.grossWeight.toFixed(3)}g / {selectedItem.netWeight.toFixed(3)}g /{' '}
                    {selectedItem.stoneWeight.toFixed(3)}g
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-amber-800">Selling Price (excl. {selectedItem.gstPercent}% GST)</div>
                  <div className="font-bold text-base text-amber-950 mt-0.5">
                    ₹{Math.round(selectedItem.sellingPrice).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
              {selectedItem.hasHuid && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 text-emerald-800 font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  BIS Hallmarked with unique 6-digit HUID verification
                </div>
              )}
              <div className="pt-2 flex justify-between items-center border-t">
                <span className="text-stone-500">
                  Availability:{' '}
                  <strong className={selectedItem.inStock ? 'text-emerald-700' : 'text-red-600'}>
                    {selectedItem.inStock ? `${selectedItem.availableQuantity} in showroom` : 'Out of stock'}
                  </strong>
                </span>
                <button
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 rounded-lg bg-stone-900 text-amber-50 font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 text-xs py-6 px-4 border-t border-stone-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <strong className="text-amber-100">Narayani Silver &amp; Gold</strong> — Purity, Trust &amp; Craftsmanship
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-amber-300 transition-colors">
              Staff &amp; Admin ERP
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
