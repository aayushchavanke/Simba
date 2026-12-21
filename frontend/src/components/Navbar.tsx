'use client';

import React from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import {
  Network,
  Truck,
  Sparkles,
  Flame,
  LogOut,
  Factory,
  Leaf
} from 'lucide-react';

interface NavbarProps {
  currentView: 'exchange' | 'graph' | 'deals';
  setCurrentView: (view: 'exchange' | 'graph' | 'deals') => void;
  onHome: () => void;
}

export default function Navbar({ currentView, setCurrentView, onHome }: NavbarProps) {
  const { deals, portalRole } = useResourceStore();
  const bidCount = deals.filter((deal) => deal.bid_price_inr_per_ton > 0).length;

  const navItems: Array<{ key: 'exchange' | 'graph' | 'deals'; label: string; icon: React.ReactNode; count?: number }> = [
    { key: 'exchange', label: 'Exchange', icon: <Sparkles className="w-4 h-4" /> },
    { key: 'graph', label: 'Graph', icon: <Network className="w-4 h-4" /> },
    { key: 'deals', label: portalRole === 'buyer' ? 'My bids' : 'Bid inbox', icon: <Truck className="w-4 h-4" />, count: bidCount },
  ];

  return (
    <header className={`portal-navbar sticky top-0 z-50 border-b backdrop-blur-md ${portalRole === 'buyer' ? 'portal-navbar-buyer' : 'portal-navbar-seller'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Brand — no gradient, just a solid mark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--portal-accent, var(--accent))' }}>
            <Flame className="w-[18px] h-[18px] text-white" strokeWidth={2.2} />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[16px] tracking-tight leading-none" style={{ color: 'var(--text-primary)' }}>
                SIMBA
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded font-mono badge-neutral">
                v3
              </span>
            </div>
            <span className="text-[10px] tracking-tight leading-tight hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                {portalRole === 'buyer' ? 'Buyer procurement portal' : 'Seller marketplace'}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center rounded-lg p-1 text-sm" style={{ background: 'rgba(168,153,138,0.04)', border: '1px solid var(--border-default)' }}>
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setCurrentView(item.key)}
              className="px-3.5 py-1.5 rounded-md transition-all duration-150 cursor-pointer flex items-center gap-2 text-[13px] font-medium"
              style={{
                background: currentView === item.key ? 'var(--bg-elevated)' : 'transparent',
                color: currentView === item.key ? 'var(--text-primary)' : 'var(--text-muted)',
                border: currentView === item.key ? '1px solid var(--border-strong)' : '1px solid transparent',
              }}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
              {item.count !== undefined && item.count > 0 && (
                <span className="ml-0.5 text-[10px] px-1.5 py-0.5 rounded font-bold badge-accent">
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className={`portal-role-tag ${portalRole === 'buyer' ? 'buyer-role-tag' : 'seller-role-tag'}`}>
            {portalRole === 'buyer' ? <Leaf size={14} /> : <Factory size={14} />}
            {portalRole === 'buyer' ? 'Buyer' : 'Seller'}
          </span>
          <button className="portal-home-button" onClick={onHome} title="Sign out">
            <LogOut size={15} /><span className="hidden sm:inline">Sign out</span>
          </button>
        </div>

      </div>
    </header>
  );
}
