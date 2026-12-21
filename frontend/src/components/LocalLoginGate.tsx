'use client';

import { FormEvent, useState } from 'react';
import { ArrowLeft, Factory, Leaf, LockKeyhole } from 'lucide-react';
import { useResourceStore } from '@/store/useResourceStore';
import type { UserRole } from '@/types';

const DEMO_LOGINS = [
  { role: 'seller' as const, title: 'Seller workspace', email: 'seller@simba.local', password: 'SellerDemo2026!', color: 'seller' },
  { role: 'seller' as const, title: 'Seller workspace 2', email: 'seller2@simba.local', password: 'SellerTwo2026!', color: 'seller' },
  { role: 'buyer' as const, title: 'Buyer workspace', email: 'buyer@simba.local', password: 'BuyerDemo2026!', color: 'buyer' },
  { role: 'buyer' as const, title: 'Buyer workspace 2', email: 'buyer2@simba.local', password: 'BuyerTwo2026!', color: 'buyer' },
];

interface LocalLoginGateProps {
  role: UserRole;
  onBack: () => void;
}

export default function LocalLoginGate({ role, onBack }: LocalLoginGateProps) {
  const { login } = useResourceStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password, role);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in to the local database.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="portal-landing auth-landing">
      <header className="landing-topbar">
        <div className="landing-brand"><span className="landing-mark"><LockKeyhole size={18} /></span><strong>SIMBA</strong><span>LOCAL MATERIAL EXCHANGE</span></div>
        <button type="button" className="portal-home-button" onClick={onBack}><ArrowLeft size={15} /> Back</button>
      </header>
      <main className="auth-content">
        <div className="auth-intro">
          <p className={`landing-kicker ${role === 'buyer' ? 'buyer-eyebrow' : 'seller-eyebrow'}`}>{role.toUpperCase()} LOCAL ACCOUNT</p>
          <h1>Sign in to<br />your {role} workspace.</h1>
          <p className="landing-description">Use a seeded local demo account. Each browser tab keeps its own sign-in.</p>
        </div>

        <div className="auth-layout">
          <form className="auth-form" onSubmit={signIn}>
            <label htmlFor="auth-email">Email</label>
            <input id="auth-email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <label htmlFor="auth-password">Password</label>
            <input id="auth-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>

          <div className="auth-demo-list">
            {DEMO_LOGINS.filter((account) => account.role === role).map((account) => (
              <button
                type="button"
                key={account.email}
                className={`auth-demo-account ${account.color}-choice`}
                onClick={() => { setEmail(account.email); setPassword(account.password); setError(''); }}
              >
                <span className="auth-demo-icon">{account.role === 'seller' ? <Factory size={19} /> : <Leaf size={19} />}</span>
                <span className="auth-demo-title">{account.title}</span>
                <span className="auth-demo-email">{account.email}</span>
                <span className="auth-demo-secret">{account.password}</span>
                <span className="auth-demo-action">Use this demo account</span>
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
