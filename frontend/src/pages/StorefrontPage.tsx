import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Gem,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  Scale,
  Award,
  MapPin,
  Phone,
  Clock,
  Menu,
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
} from 'lucide-react';
import api from '../api/client';

interface CatalogItem {
  id: string;
  name: string;
  category: string;
  metalType: string;
  purity: string;
  grossWeight: number;
  netWeight: number;
  stoneWeight: number;
  sellingPrice: number;
  gstPercent: number;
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

const FEATURED_CATEGORIES = [
  {
    name: 'Ring',
    title: 'Gold & Diamond Rings',
    subtitle: 'Traditional & solitaire designs',
    accent: 'from-amber-900/90 to-stone-950',
  },
  {
    name: 'Chain',
    title: 'Chains & Mangalsutras',
    subtitle: '22K Gold & 925 Sterling Silver',
    accent: 'from-stone-800 to-stone-950',
  },
  {
    name: 'Necklace',
    title: 'Bridal Necklaces',
    subtitle: 'Kundan, Antique & Temple sets',
    accent: 'from-amber-950 to-stone-900',
  },
  {
    name: 'Bangle',
    title: 'Bangles & Kadas',
    subtitle: 'Handcrafted heirloom pieces',
    accent: 'from-stone-900 to-amber-950',
  },
  {
    name: 'Earring',
    title: 'Jhumkas & Earrings',
    subtitle: 'Festive & daily-wear elegance',
    accent: 'from-amber-900/80 to-stone-950',
  },
  {
    name: 'Coin',
    title: 'Pure Bullion Coins',
    subtitle: '999 Silver & 24K Gold gifting',
    accent: 'from-slate-800 to-stone-950',
  },
];

export const StorefrontPage: React.FC = () => {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [rates, setRates] = useState<{ label: string; ratePerGram: number }[]>([]);
  const [metalFilter, setMetalFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({ name: '', phone: '', message: '' });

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

  const handleCategoryCardClick = (catName: string) => {
    setMetalFilter('All');
    setCategoryFilter(catName);
    const el = document.getElementById('collections');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInquirySent(true);
    setInquiryForm({ name: '', phone: '', message: '' });
  };

  return (
    <div id="home" className="min-h-screen flex flex-col bg-[#FAF8F5] text-stone-900">
      {/* Live Bullion Rates Ticker */}
      {rates.length > 0 && (
        <div className="bg-stone-950 text-amber-200 text-[11px] py-2 px-4 border-b border-amber-500/20">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-1">
            <span className="font-semibold uppercase tracking-widest text-amber-400">
              Today&apos;s Indicative Bullion Rates
            </span>
            <div className="flex flex-wrap items-center justify-center gap-5">
              {rates.map((r) => (
                <span key={r.label} className="font-mono">
                  {r.label}:{' '}
                  <strong className="text-amber-50">₹{r.ratePerGram.toLocaleString('en-IN')}/g</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Luxury Header */}
      <header className="bg-stone-900/95 backdrop-blur-md text-amber-50 sticky top-0 z-40 border-b border-amber-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <a href="#home" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-md">
              <Gem className="w-5 h-5 text-stone-950" />
            </div>
            <div>
              <div className="font-serif-display font-bold text-base sm:text-lg tracking-wider text-amber-50">
                NARAYANI
              </div>
              <div className="text-[10px] text-amber-300/90 uppercase tracking-[0.22em]">
                Silver &amp; Gold
              </div>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-medium uppercase tracking-widest text-stone-300">
            <a href="#home" className="hover:text-amber-300 transition-colors">
              Home
            </a>
            <a href="#categories" className="hover:text-amber-300 transition-colors">
              Categories
            </a>
            <a href="#collections" className="hover:text-amber-300 transition-colors">
              Collections
            </a>
            <a href="#about" className="hover:text-amber-300 transition-colors">
              About Us
            </a>
            <a href="#showroom" className="hover:text-amber-300 transition-colors">
              Showroom
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="#showroom"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold tracking-wide transition-colors"
            >
              Book Visit
            </a>
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="md:hidden p-2 rounded-lg text-amber-200 hover:bg-stone-800"
              aria-label="Toggle Menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden bg-stone-900 border-t border-stone-800 px-4 py-4 space-y-3 text-xs uppercase tracking-widest text-stone-200">
            <a href="#home" onClick={() => setMobileNavOpen(false)} className="block py-1.5 hover:text-amber-300">
              Home
            </a>
            <a href="#categories" onClick={() => setMobileNavOpen(false)} className="block py-1.5 hover:text-amber-300">
              Categories
            </a>
            <a href="#collections" onClick={() => setMobileNavOpen(false)} className="block py-1.5 hover:text-amber-300">
              Collections
            </a>
            <a href="#about" onClick={() => setMobileNavOpen(false)} className="block py-1.5 hover:text-amber-300">
              About Us
            </a>
            <a href="#showroom" onClick={() => setMobileNavOpen(false)} className="block py-1.5 hover:text-amber-300">
              Showroom &amp; Contact
            </a>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-stone-950 via-stone-900 to-amber-950 text-amber-50 overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-amber-400 via-transparent to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 relative z-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-medium tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            BIS 916 HUID Hallmarked Gold &amp; Certified Silver
          </div>

          <h1 className="font-serif-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight max-w-4xl mx-auto">
            Crafted in Purity. <br className="hidden sm:block" />
            <span className="text-amber-400 italic font-medium">Celebrated for Generations.</span>
          </h1>

          <p className="text-sm sm:text-base text-stone-300 max-w-2xl mx-auto leading-relaxed">
            Welcome to <strong className="text-amber-100">Narayani Silver &amp; Gold</strong> — your
            trusted destination for bridal heritage necklaces, everyday 22K gold ornaments, 925
            sterling silver, and certified bullion coins.
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href="#collections"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold transition-all shadow-lg"
            >
              Explore Collections
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#about"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-amber-400/40 hover:bg-amber-500/10 text-amber-100 text-sm font-medium transition-all"
            >
              Our Heritage
            </a>
          </div>
        </div>
      </section>

      {/* Shop by Category Section */}
      <section id="categories" className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="text-center space-y-2">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
            Curated Categories
          </div>
          <h2 className="font-serif-display text-2xl sm:text-4xl font-bold text-stone-900">
            Explore by Jewellery Category
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURED_CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              onClick={() => handleCategoryCardClick(cat.name)}
              className={`group text-left rounded-2xl p-6 bg-gradient-to-br ${cat.accent} text-amber-50 shadow-sm hover:shadow-xl transition-all border border-amber-500/20 relative overflow-hidden`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-[11px] uppercase tracking-widest text-amber-300/80">
                    {cat.name}
                  </span>
                  <h3 className="font-serif-display text-xl font-bold text-white group-hover:text-amber-300 transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-stone-300">{cat.subtitle}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                  <Gem className="w-5 h-5 text-amber-400" />
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 group-hover:translate-x-1 transition-transform">
                View Designs <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Jewellery Collections Gallery */}
      <section id="collections" className="bg-white border-y border-stone-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-7">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
                Signature Showcase
              </div>
              <h2 className="font-serif-display text-2xl sm:text-4xl font-bold text-stone-900 mt-1">
                Our Jewellery Collection
              </h2>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchCatalog()}
                placeholder="Search ring, necklace, 22K, 925..."
                className="w-full pl-10 pr-16 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-full focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                onClick={fetchCatalog}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full bg-stone-900 text-amber-300 text-xs font-semibold"
              >
                Search
              </button>
            </div>
          </div>

          {/* Metal & Category Filter Bar */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {METAL_TABS.map((m) => (
                <button
                  key={m}
                  onClick={() => setMetalFilter(m)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                    metalFilter === m
                      ? 'bg-stone-900 text-amber-300 shadow-sm'
                      : 'bg-stone-100 text-stone-700 hover:bg-amber-50'
                  }`}
                >
                  {m === 'All' ? 'All Metals' : m}
                </button>
              ))}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    categoryFilter === cat
                      ? 'bg-amber-500 text-stone-950 font-semibold'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="py-16 text-center text-stone-500 text-sm">
              Loading Narayani Silver &amp; Gold showcase...
            </div>
          ) : catalog.length === 0 ? (
            <div className="py-14 text-center bg-stone-50 rounded-2xl border border-stone-200 text-stone-500 text-sm">
              No designs matched your filter. Try selecting &quot;All Metals&quot; or &quot;All&quot;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {catalog.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="group bg-[#FAF8F5] rounded-2xl border border-stone-200 hover:border-amber-400 shadow-xs hover:shadow-lg transition-all cursor-pointer overflow-hidden flex flex-col"
                >
                  <div className="h-48 bg-gradient-to-br from-amber-50 via-stone-100 to-amber-100/60 flex flex-col items-center justify-center relative p-4">
                    <div className="w-16 h-16 rounded-full bg-white border border-amber-200 shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Gem
                        className={`w-7 h-7 ${
                          item.metalType === 'Gold'
                            ? 'text-amber-600'
                            : item.metalType === 'Silver'
                            ? 'text-slate-500'
                            : 'text-amber-700'
                        }`}
                      />
                    </div>
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-[11px] font-bold bg-stone-900 text-amber-300">
                      {item.purity} {item.metalType}
                    </span>
                    <span className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-white/90 text-stone-700 border border-stone-200">
                      {item.category}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4 bg-white">
                    <div>
                      <h3 className="font-serif-display font-bold text-lg text-stone-900 group-hover:text-amber-800 transition-colors">
                        {item.name}
                      </h3>
                      <p className="text-xs text-stone-500 mt-1 line-clamp-2">{item.description}</p>
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-end justify-between">
                      <div className="text-xs text-stone-600 space-y-0.5">
                        <div>
                          Gross Wt: <span className="font-mono font-semibold">{item.grossWeight.toFixed(3)}g</span>
                        </div>
                        <div>
                          Net Wt: <span className="font-mono font-semibold">{item.netWeight.toFixed(3)}g</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wider text-stone-400">
                          Indicative Price
                        </div>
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
        </div>
      </section>

      {/* About Us & Trust Pillars */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
              About Narayani Silver &amp; Gold
            </div>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-900 leading-snug">
              A Legacy of Purity, Fair Pricing &amp; Heirloom Craftsmanship
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              At Narayani Silver &amp; Gold, every ornament is a promise of authenticity. From
              intricately carved 22K bridal necklaces and daily-wear rings to 925 sterling silver and
              999 pure bullion coins, our master artisans blend timeless Indian heritage with modern
              precision.
            </p>
            <p className="text-sm text-stone-600 leading-relaxed">
              We believe in complete transparency — every piece carries verified purity certification,
              exact gross and net weight disclosure, and clear making charges with zero hidden costs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-2">
              <ShieldCheck className="w-7 h-7 text-amber-600" />
              <h3 className="font-bold text-sm text-stone-900">100% BIS HUID Hallmarked</h3>
              <p className="text-xs text-stone-500">
                Every gold ornament is hallmarked with a verifiable 6-digit HUID code for guaranteed purity.
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-2">
              <Scale className="w-7 h-7 text-amber-600" />
              <h3 className="font-bold text-sm text-stone-900">Transparent Weight &amp; Billing</h3>
              <p className="text-xs text-stone-500">
                Clear breakdown of net metal weight, stone weight, making charges, and GST on every invoice.
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-2">
              <HeartHandshake className="w-7 h-7 text-amber-600" />
              <h3 className="font-bold text-sm text-stone-900">Lifetime Exchange &amp; Buyback</h3>
              <p className="text-xs text-stone-500">
                Fair market valuation on old gold and silver exchanges with instant testing in front of you.
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-2">
              <Award className="w-7 h-7 text-amber-600" />
              <h3 className="font-bold text-sm text-stone-900">Custom Bridal Orders</h3>
              <p className="text-xs text-stone-500">
                Bespoke designs crafted to your exact weight and budget preferences by skilled karigars.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Showroom & Contact Section */}
      <section id="showroom" className="bg-stone-900 text-amber-50 py-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div className="space-y-5">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              Visit Our Showroom
            </div>
            <h2 className="font-serif-display text-3xl font-bold text-white">
              Experience Our Collection in Person
            </h2>
            <p className="text-sm text-stone-300">
              Looking for bridal jewellery, custom orders, or bullion investment? Visit our showroom or
              send an inquiry for a private consultation.
            </p>

            <div className="space-y-3 text-sm text-stone-300 pt-2">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <span>Narayani Silver &amp; Gold Showroom, Main Sarafa Bazaar, Heritage Arcade</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-amber-400 shrink-0" />
                <span>Mon – Sun: 10:30 AM – 8:30 PM</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-amber-400 shrink-0" />
                <span>+91 98200 00000</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleInquirySubmit}
            className="bg-stone-950/70 border border-amber-500/20 rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-serif-display text-xl font-bold text-amber-100">
              Book a Showroom Appointment
            </h3>
            {inquirySent && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Thank you! Our showroom team will contact you shortly.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                required
                value={inquiryForm.name}
                onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                placeholder="Your Full Name *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-700 text-white placeholder-stone-400 focus:outline-none focus:border-amber-400"
              />
              <input
                required
                value={inquiryForm.phone}
                onChange={(e) => setInquiryForm({ ...inquiryForm, phone: e.target.value })}
                placeholder="Mobile Number *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-700 text-white placeholder-stone-400 focus:outline-none focus:border-amber-400"
              />
            </div>
            <textarea
              rows={3}
              value={inquiryForm.message}
              onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
              placeholder="Interested in bridal necklaces, gold rings, silver coins..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-700 text-xs text-white placeholder-stone-400 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-sm transition-colors"
            >
              Request Callback
            </button>
          </form>
        </div>
      </section>

      {/* Product Detail Modal (Public-safe details only) */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="bg-stone-900 px-6 py-4 flex items-center justify-between text-amber-50">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-amber-400">
                  {selectedItem.purity} {selectedItem.metalType} • {selectedItem.category}
                </div>
                <h3 className="font-serif-display font-bold text-xl">{selectedItem.name}</h3>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <p className="text-stone-600 text-sm leading-relaxed">{selectedItem.description}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                  <div className="text-stone-500">Gross Weight</div>
                  <div className="font-bold font-mono text-sm text-stone-900 mt-0.5">
                    {selectedItem.grossWeight.toFixed(3)} g
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                  <div className="text-stone-500">Net Metal Weight</div>
                  <div className="font-bold font-mono text-sm text-stone-900 mt-0.5">
                    {selectedItem.netWeight.toFixed(3)} g
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                  <div className="text-stone-500">Purity</div>
                  <div className="font-bold text-sm text-stone-900 mt-0.5">
                    {selectedItem.purity} {selectedItem.metalType}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-amber-800">Indicative Price (excl. {selectedItem.gstPercent}% GST)</div>
                  <div className="font-bold text-base text-amber-950 mt-0.5">
                    ₹{Math.round(selectedItem.sellingPrice).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 text-emerald-800 font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                BIS Hallmarked Purity &amp; Transparent Showroom Billing
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-stone-100">
                <a
                  href="#showroom"
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold"
                >
                  Inquire at Showroom
                </a>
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

      {/* Premium Multi-Column Footer */}
      <footer className="bg-stone-950 text-stone-400 text-xs py-12 px-4 sm:px-6 border-t border-stone-800">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-stone-800/80">
          <div className="space-y-3">
            <div className="font-serif-display text-lg font-bold text-amber-100">
              NARAYANI SILVER &amp; GOLD
            </div>
            <p className="text-stone-400 leading-relaxed">
              Celebrating Indian craftsmanship with 100% BIS Hallmarked 22K Gold, 925 Sterling Silver,
              and certified bullion.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-amber-200 uppercase tracking-wider">Quick Links</div>
            <ul className="space-y-1.5">
              <li><a href="#home" className="hover:text-amber-300">Home</a></li>
              <li><a href="#categories" className="hover:text-amber-300">Categories</a></li>
              <li><a href="#collections" className="hover:text-amber-300">Collections</a></li>
              <li><a href="#about" className="hover:text-amber-300">About Us</a></li>
              <li><a href="#showroom" className="hover:text-amber-300">Visit Showroom</a></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-amber-200 uppercase tracking-wider">Collections</div>
            <ul className="space-y-1.5">
              <li><button onClick={() => handleCategoryCardClick('Ring')} className="hover:text-amber-300">Gold Rings</button></li>
              <li><button onClick={() => handleCategoryCardClick('Chain')} className="hover:text-amber-300">Mangalsutras &amp; Chains</button></li>
              <li><button onClick={() => handleCategoryCardClick('Necklace')} className="hover:text-amber-300">Bridal Necklaces</button></li>
              <li><button onClick={() => handleCategoryCardClick('Coin')} className="hover:text-amber-300">Silver &amp; Gold Coins</button></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-amber-200 uppercase tracking-wider">Our Promise</div>
            <ul className="space-y-1.5 text-stone-400">
              <li>BIS 916 HUID Certified Gold</li>
              <li>Transparent Making Charges</li>
              <li>100% Old Gold Exchange Value</li>
              <li className="pt-2">
                <Link to="/admin" className="text-stone-500 hover:text-amber-300 underline">
                  Authorized Staff / Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-stone-500">
          <div>© {new Date().getFullYear()} Narayani Silver &amp; Gold. All rights reserved.</div>
          <div>Purity • Trust • Tradition</div>
        </div>
      </footer>
    </div>
  );
};
