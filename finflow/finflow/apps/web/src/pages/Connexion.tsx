import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuthStore } from '../lib/store';
import { Btn } from '../components/ui';

export default function ConnexionPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore(s => s.setAuth);
  const [mode, setMode] = useState<'connexion' | 'inscription'>('connexion');
  const [form, setForm] = useState({ email: 'demo@finflow.ca', motDePasse: 'demo1234', nom: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      const res = mode === 'connexion'
        ? await api.connexion(form.email, form.motDePasse)
        : await api.inscription(form.email, form.motDePasse, form.nom);
      setAuth(res.token, res.user);
      navigate('/');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ width: 400, maxWidth: '100%' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 44, height: 44, background: 'var(--text)', borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', fontSize: 22 }}>
            <span style={{ color: 'white' }}>◆</span>
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-.4px', marginBottom: 4 }}>FinFlow</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>Trésorerie personnelle</p>
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 28 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 2, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: 3, marginBottom: 22 }}>
            {(['connexion', 'inscription'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)} style={{
                flex: 1, padding: '7px 0', borderRadius: 6, fontSize: 13, fontWeight: 500, cursor: 'pointer',
                border: 'none', fontFamily: 'var(--font)',
                background: mode === m ? 'var(--surface)' : 'none',
                color: mode === m ? 'var(--text)' : 'var(--muted)',
                boxShadow: mode === m ? 'var(--shadow)' : 'none',
              }}>
                {m === 'connexion' ? 'Connexion' : 'Inscription'}
              </button>
            ))}
          </div>

          {mode === 'inscription' && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--muted)', letterSpacing: '.05em', textTransform: 'uppercase', marginBottom: 5 }}>Nom complet</label>
              <input value={form.nom} onChange={e => set('nom', e.target.value)} placeholder="Marie Tremblay" />
            </div>
          )}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--muted)', letterSpacing: '.05em', textTransform: 'uppercase', marginBottom: 5 }}>Courriel</label>
            <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="vous@exemple.com" />
          </div>
          <div style={{ marginBottom: 22 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--muted)', letterSpacing: '.05em', textTransform: 'uppercase', marginBottom: 5 }}>Mot de passe</label>
            <input type="password" value={form.motDePasse} onChange={e => set('motDePasse', e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
          </div>

          {error && <div style={{ background: 'var(--red-bg)', border: '1px solid #fca5a5', borderRadius: 6, padding: '8px 12px', fontSize: 12, color: 'var(--red)', marginBottom: 14 }}>{error}</div>}

          <Btn variant="primary" onClick={handleSubmit} loading={loading} style={{ width: '100%', justifyContent: 'center', padding: '10px 0', fontSize: 14 }}>
            {mode === 'connexion' ? 'Se connecter' : "S'inscrire"}
          </Btn>

          {mode === 'connexion' && (
            <div style={{ marginTop: 16, padding: '12px 14px', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12, color: 'var(--muted)' }}>
              <strong style={{ color: 'var(--text)' }}>Compte de démonstration</strong><br />
              demo@finflow.ca · demo1234
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
