'use client';

import React from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { 
  Truck, 
  CheckCircle2, 
  Package, 
  ArrowRight, 
  FileCheck, 
  ShieldCheck, 
  CircleDot, 
  Wind,
  FileSignature,
  Building2,
  Calendar,
  Check
} from 'lucide-react';

const STATUS_STEPS: Array<{ key: string; label: string }> = [
  { key: 'Proposal Sent', label: 'Proposal Dispatched' },
  { key: 'Contract Signed', label: 'Contract Signed' },
  { key: 'Carrier Dispatched', label: 'Carrier Dispatched' },
  { key: 'In Transit', label: 'In Transit' },
  { key: 'Delivered & Certified', label: 'Delivered & Certified' },
];

export default function ActiveDealsView() {
  const { deals, updateDealStatus } = useResourceStore();
  
  const getStatusIndex = (status: string) => STATUS_STEPS.findIndex((s) => s.key === status);
  const getNextStatus = (s: string) => { 
    const i = getStatusIndex(s); 
    return i < STATUS_STEPS.length - 1 ? STATUS_STEPS[i + 1].key : null; 
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-subtle)' }}>
            <Truck className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Bilateral Deals &amp; Material Transfer Agreements (MTA)
              </h3>
              <span className="badge badge-success text-[10px]">
                Live SQLite Synced
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {deals.length} active bilateral {deals.length === 1 ? 'transaction' : 'transactions'} across Buyer &amp; Seller portals
            </p>
          </div>
        </div>
      </div>

      {deals.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center" style={{ background: 'rgba(168,153,138,0.04)' }}>
            <Wind className="w-7 h-7" style={{ color: 'var(--text-muted)' }} />
          </div>
          <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>No active deals in database</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Post a byproduct or feedstock stream, initiate an exchange proposal or sign an MTA to create transactions.
          </p>
        </div>
      ) : (
        <div className="space-y-4 stagger-children">
          {deals.map((deal) => {
            const currentIdx = getStatusIndex(deal.status);
            const nextStatus = getNextStatus(deal.status);
            const isPendingAcceptance = deal.status === 'Proposal Sent';

            return (
              <div 
                key={deal.order_id} 
                className="p-5 rounded-xl border transition-all" 
                style={{ 
                  background: isPendingAcceptance ? 'rgba(194, 104, 58, 0.04)' : 'rgba(168,153,138,0.02)', 
                  borderColor: isPendingAcceptance ? 'rgba(194, 104, 58, 0.3)' : 'var(--border-default)' 
                }}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold font-mono text-stone-100">{deal.order_id}</span>
                      <span className="badge badge-accent text-[10px] font-mono">{deal.agreement_ref}</span>
                    </div>
                    <p className="text-xs font-mono text-stone-400">Waybill: {deal.tracking_number}</p>
                  </div>
                  <span className={`badge ${currentIdx >= 4 ? 'badge-success' : currentIdx >= 1 ? 'badge-info' : 'badge-warning'}`}>
                    {deal.status}
                  </span>
                </div>

                {/* Bilateral Transfer Flow */}
                <div className="grid grid-cols-[1fr_auto_1fr] gap-3 items-center mb-4 p-3 rounded-xl bg-stone-900/60 border border-stone-800">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase font-semibold text-amber-500">Generator (Supplier)</p>
                    <p className="text-sm font-bold text-stone-100 truncate">{deal.seller_name}</p>
                    <p className="text-xs text-stone-300 truncate">{deal.material_name}</p>
                  </div>

                  <ArrowRight className="w-5 h-5 text-stone-500 shrink-0" />

                  <div className="min-w-0">
                    <p className="text-[10px] uppercase font-semibold text-emerald-400">Off-Taker (Procuring)</p>
                    <p className="text-sm font-bold text-stone-100 truncate">{deal.buyer_name}</p>
                    <p className="text-xs text-stone-300 truncate">{deal.buyer_industry_term}</p>
                  </div>
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="p-2 rounded-lg text-center bg-stone-900/40 border border-stone-800">
                    <span className="text-[10px] text-stone-400 block">Allocated Tonnage</span>
                    <span className="font-bold text-xs text-stone-100">{deal.quantity_tons} MT</span>
                  </div>

                  <div className="p-2 rounded-lg text-center bg-stone-900/40 border border-stone-800">
                    <span className="text-[10px] text-stone-400 block">Estimated Net Savings</span>
                    <span className="font-bold text-xs text-amber-400">₹{(deal.deal_value_inr / 1000).toFixed(0)}K</span>
                  </div>

                  <div className="p-2 rounded-lg text-center bg-stone-900/40 border border-stone-800">
                    <span className="text-[10px] text-stone-400 block">Scope 3 CO₂ Abated</span>
                    <span className="font-bold text-xs text-emerald-400">+{deal.co2_saved_tons} T</span>
                  </div>
                </div>

                {/* Status Stepper Progression */}
                <div className="flex items-center gap-1 mb-4 overflow-x-auto pb-1">
                  {STATUS_STEPS.map((step, idx) => (
                    <React.Fragment key={step.key}>
                      <div 
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-medium whitespace-nowrap"
                        style={{
                          background: idx <= currentIdx ? 'var(--accent-subtle)' : 'rgba(168,153,138,0.03)',
                          color: idx <= currentIdx ? 'var(--accent)' : 'var(--text-muted)',
                          border: idx <= currentIdx ? '1px solid rgba(194,104,58,0.2)' : '1px solid var(--border-default)',
                        }}
                      >
                        {idx < currentIdx ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> :
                          idx === currentIdx ? <CircleDot className="w-3 h-3 animate-pulse-subtle" /> :
                            <span className="w-2.5 h-2.5 rounded-full block border border-stone-600" />}
                        <span>{step.label}</span>
                      </div>
                      {idx < STATUS_STEPS.length - 1 && (
                        <div 
                          className="flex-1 min-w-[12px] h-0.5 rounded" 
                          style={{ background: idx < currentIdx ? 'rgba(194,104,58,0.3)' : 'var(--border-default)' }} 
                        />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {/* Counter-Sign / Advance Status Action Buttons */}
                {isPendingAcceptance ? (
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => updateDealStatus(deal.order_id, 'Contract Signed')} 
                      className="btn-primary w-full text-xs py-2 shadow-lg flex items-center justify-center gap-2"
                    >
                      <FileSignature className="w-4 h-4" />
                      Accept Deal &amp; Counter-Sign Material Transfer Agreement
                    </button>
                  </div>
                ) : nextStatus ? (
                  <button 
                    onClick={() => updateDealStatus(deal.order_id, nextStatus as any)} 
                    className="btn-secondary w-full text-xs py-2 flex items-center justify-center gap-2"
                  >
                    <ArrowRight className="w-3.5 h-3.5" /> Advance Fulfillment to: <span className="font-semibold text-amber-400">{nextStatus}</span>
                  </button>
                ) : (
                  <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-800/40 text-center text-xs text-emerald-400 font-semibold flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Transaction Completed &amp; Certified in Knowledge Graph
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
