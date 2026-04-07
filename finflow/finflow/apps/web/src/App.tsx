import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './lib/store';
import { Sidebar } from './components/Sidebar';
import ConnexionPage from './pages/Connexion';
import DashboardPage from './pages/Dashboard';
import ComptesPage from './pages/Comptes';
import TransactionsPage from './pages/Transactions';
import CalendrierPage from './pages/Calendrier';
import { BudgetsPage, CartesPage, AlertesPage, SimulationPage, RapportsPage, ParametresPage } from './pages/OtherPages';

const qc = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});

function ProtectedLayout() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated());
  if (!isAuthenticated) return <Navigate to="/connexion" replace />;
  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, overflowY: 'auto' }}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/comptes" element={<ComptesPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/calendrier" element={<CalendrierPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route path="/cartes" element={<CartesPage />} />
          <Route path="/alertes" element={<AlertesPage />} />
          <Route path="/simulation" element={<SimulationPage />} />
          <Route path="/rapports" element={<RapportsPage />} />
          <Route path="/parametres" element={<ParametresPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/connexion" element={<ConnexionPage />} />
          <Route path="/*" element={<ProtectedLayout />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
