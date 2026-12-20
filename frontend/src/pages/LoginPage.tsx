import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gem, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@narayanijewels.com');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/admin');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (em: string, pw: string) => {
    setEmail(em);
    setPassword(pw);
  };

  return (
    <div className="min-h-screen bg-stone-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-stone-900 px-6 py-7 text-center border-b border-amber-500/30">
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center mx-auto mb-3">
            <Gem className="w-6 h-6 text-amber-400" />
          </div>
          <h1 className="text-xl font-bold text-amber-50 tracking-wide">NARAYANI SILVER & GOLD</h1>
          <p className="text-xs text-amber-300/80 uppercase tracking-widest mt-1">
            Jewellery ERP & Barcode Ecosystem
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-stone-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-sm transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In to ERP'}
          </button>

          <div className="pt-3 border-t border-stone-200">
            <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider mb-2">
              Quick Role Presets
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => quickLogin('admin@narayanijewels.com', 'Admin@123')}
                className="px-2 py-1.5 text-[11px] font-medium rounded bg-stone-100 hover:bg-amber-100 text-stone-700"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => quickLogin('cashier@narayanijewels.com', 'Cashier@123')}
                className="px-2 py-1.5 text-[11px] font-medium rounded bg-stone-100 hover:bg-amber-100 text-stone-700"
              >
                Cashier
              </button>
              <button
                type="button"
                onClick={() => quickLogin('inventory@narayanijewels.com', 'Staff@123')}
                className="px-2 py-1.5 text-[11px] font-medium rounded bg-stone-100 hover:bg-amber-100 text-stone-700"
              >
                Inventory
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
