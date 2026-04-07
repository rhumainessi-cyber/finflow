const BASE = '/api';

function getToken() {
  return localStorage.getItem('finflow_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401) {
    localStorage.removeItem('finflow_token');
    localStorage.removeItem('finflow_user');
    window.location.href = '/connexion';
    throw new Error('Session expirée');
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erreur serveur');
  return data as T;
}

export const api = {
  // Auth
  connexion: (email: string, motDePasse: string) =>
    request<{ token: string; user: any }>('/auth/connexion', { method: 'POST', body: JSON.stringify({ email, motDePasse }) }),
  inscription: (email: string, motDePasse: string, nom: string) =>
    request<{ token: string; user: any }>('/auth/inscription', { method: 'POST', body: JSON.stringify({ email, motDePasse, nom }) }),

  // Dashboard
  dashboard: () => request<any>('/dashboard'),

  // Accounts
  getAccounts: () => request<any[]>('/accounts'),
  createAccount: (data: any) => request<any>('/accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateAccount: (id: string, data: any) => request<any>(`/accounts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteAccount: (id: string) => request<any>(`/accounts/${id}`, { method: 'DELETE' }),
  getProjection: (id: string, horizon = 90) => request<any>(`/accounts/${id}/projection?horizon=${horizon}`),

  // Transactions
  getTransactions: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<any[]>(`/transactions${qs}`);
  },
  createTransaction: (data: any) => request<any>('/transactions', { method: 'POST', body: JSON.stringify(data) }),
  updateTransaction: (id: string, data: any) => request<any>(`/transactions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteTransaction: (id: string) => request<any>(`/transactions/${id}`, { method: 'DELETE' }),

  // Budgets
  getBudgets: (periode?: string) => {
    const qs = periode ? `?periode=${periode}` : '';
    return request<any[]>(`/budgets${qs}`);
  },
  saveBudget: (data: any) => request<any>('/budgets', { method: 'POST', body: JSON.stringify(data) }),

  // Alerts
  getAlerts: () => request<any[]>('/alerts'),
  markAlertRead: (id: string) => request<any>(`/alerts/${id}/lue`, { method: 'PATCH' }),
  markAllAlertsRead: () => request<any>('/alerts/tout-lire', { method: 'PATCH' }),

  // Categories
  getCategories: () => request<any[]>('/categories'),
  createCategory: (data: any) => request<any>('/categories', { method: 'POST', body: JSON.stringify(data) }),

  // Simulation
  runSimulation: (type: string, params: any) =>
    request<any>('/simulation/scenario', { method: 'POST', body: JSON.stringify({ type, params }) }),
};
