import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { ScannerPage } from './pages/ScannerPage';
import { LabelsPage } from './pages/LabelsPage';
import { BillingPage } from './pages/BillingPage';
import { StockInPage } from './pages/StockInPage';
import { StockOutPage } from './pages/StockOutPage';
import { ReturnsPage } from './pages/ReturnsPage';
import { ScanLogsPage } from './pages/ScanLogsPage';
import { StorefrontPage } from './pages/StorefrontPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-sm text-stone-500">Loading...</div>;
  if (!token) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<StorefrontPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/admin/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
          <Route path="/admin/scanner" element={<ProtectedRoute><ScannerPage /></ProtectedRoute>} />
          <Route path="/admin/labels" element={<ProtectedRoute><LabelsPage /></ProtectedRoute>} />
          <Route path="/admin/billing" element={<ProtectedRoute><BillingPage /></ProtectedRoute>} />
          <Route path="/admin/stock-in" element={<ProtectedRoute><StockInPage /></ProtectedRoute>} />
          <Route path="/admin/stock-out" element={<ProtectedRoute><StockOutPage /></ProtectedRoute>} />
          <Route path="/admin/returns" element={<ProtectedRoute><ReturnsPage /></ProtectedRoute>} />
          <Route path="/admin/scan-logs" element={<ProtectedRoute><ScanLogsPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
