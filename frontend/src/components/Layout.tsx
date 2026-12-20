import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Gem,
  ScanLine,
  Printer,
  ShoppingBag,
  ArrowDownToLine,
  ArrowUpFromLine,
  RotateCcw,
  History,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/inventory', label: 'Inventory & SKUs', icon: Gem },
  { to: '/admin/scanner', label: 'Mobile Scanner', icon: ScanLine },
  { to: '/admin/billing', label: 'POS Billing', icon: ShoppingBag },
  { to: '/admin/labels', label: 'Barcode Labels', icon: Printer },
  { to: '/admin/stock-in', label: 'Stock Inward', icon: ArrowDownToLine },
  { to: '/admin/stock-out', label: 'Stock Outward', icon: ArrowUpFromLine },
  { to: '/admin/returns', label: 'Returns & Exchange', icon: RotateCcw },
  { to: '/admin/scan-logs', label: 'Scan Audit Logs', icon: History },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-stone-50">
      {/* Mobile Header */}
      <header className="md:hidden bg-stone-900 text-amber-50 px-4 py-3 flex items-center justify-between no-print sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <Gem className="w-6 h-6 text-amber-400" />
          <div>
            <div className="font-bold text-sm tracking-wide">NARAYANI</div>
            <div className="text-[10px] text-amber-300/80 uppercase tracking-widest">Silver & Gold ERP</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg hover:bg-stone-800"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } md:flex md:w-64 md:flex-col bg-stone-900 text-stone-200 shrink-0 no-print z-30`}
      >
        <div className="hidden md:flex items-center gap-3 px-6 py-5 border-b border-stone-800">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
            <Gem className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="font-bold text-amber-50 tracking-wide text-sm">NARAYANI</h1>
            <p className="text-[11px] text-amber-400/90 tracking-wider uppercase">Silver & Gold ERP</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/admin'
                ? location.pathname === '/admin'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-amber-500 text-stone-950 shadow-sm'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-amber-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-800">
          <div className="mb-3">
            <p className="text-xs font-semibold text-amber-50 truncate">{user?.name}</p>
            <p className="text-[11px] text-stone-400 uppercase tracking-wider">{user?.role?.replace('_', ' ')}</p>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-stone-800 hover:bg-red-950/60 hover:text-red-300 text-xs font-medium text-stone-300 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
};
