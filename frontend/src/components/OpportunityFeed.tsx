'use client';

import React from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { Zap, ArrowRight, Factory, Leaf, FlaskConical, Send, CheckCircle2, Wind } from 'lucide-react';

export default function OpportunityFeed() {
  const { matches, isLoading, sendProposal } = useResourceStore();

  if (isLoading) {
    return (
      <div className="card p-8 flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--border-strong)', borderTopColor: 'var(--accent)' }} />
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Scanning knowledge graph for matches...</p>
      </div>
    );
  }

  return (
    <div className="card p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(201,168,76,0.08)' }}>
            <Zap className="w-4 h-4" style={{ color: 'var(--status-warning)' }} />
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Symbiosis Opportunities</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {matches.length} cross-industry {matches.length === 1 ? 'match' : 'matches'} discovered
            </p>
          </div>
        </div>
        {matches.length > 0 && (
          <span className="badge badge-warning animate-pulse-subtle">
            <Zap className="w-3 h-3" /> Live
          </span>
        )}
      </div>

      {matches.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center" style={{ background: 'rgba(168,153,138,0.04)' }}>
            <Wind className="w-7 h-7" style={{ color: 'var(--text-muted)' }} />
          </div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No matches yet</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Register streams or upload manifests to discover matches</p>
        </div>
      ) : (
        <div className="space-y-4 stagger-children">
          {matches.map((match) => (
            <div key={match.id} className="p-5 rounded-xl transition-all" style={{ background: 'rgba(168,153,138,0.02)', border: '1px solid var(--border-default)' }}>
              {/* Score + Status */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-subtle)', border: '1px solid rgba(194,104,58,0.15)' }}>
                    <span className="text-sm font-bold" style={{ color: 'var(--accent)' }}>{match.match_score}%</span>
                  </div>
                  <span className="badge badge-accent text-[10px]">EWC {match.ewc_code}</span>
                </div>
                <span className={`badge ${match.status === 'Request Sent' ? 'badge-warning' : 'badge-success'}`}>
                  {match.status === 'Request Sent' ? <><CheckCircle2 className="w-3 h-3" /> Sent</> : <><Zap className="w-3 h-3" /> Match</>}
                </span>
              </div>

              {/* Seller → Buyer Bridge */}
              <div className="grid grid-cols-[1fr_auto_1fr] gap-3 items-center mb-4">
                <div className="p-3 rounded-lg" style={{ background: 'rgba(168,153,138,0.04)', border: '1px solid var(--border-default)' }}>
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Factory className="w-3 h-3" style={{ color: 'var(--text-secondary)' }} />
                    <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Seller</span>
                  </div>
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{match.seller_material_name}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{match.seller_facility}</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{match.seller_industry}</p>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <ArrowRight className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                  <span className="text-[9px] text-center" style={{ color: 'var(--text-muted)' }}>Graph<br />Bridge</span>
                </div>

                <div className="p-3 rounded-lg" style={{ background: 'rgba(168,153,138,0.04)', border: '1px solid var(--border-default)' }}>
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Leaf className="w-3 h-3" style={{ color: 'var(--text-secondary)' }} />
                    <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Buyer</span>
                  </div>
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{match.buyer_required_name}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{match.buyer_facility}</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{match.buyer_industry}</p>
                </div>
              </div>

              {/* Chemicals */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {match.chemical_bridge.slice(0, 3).map((chem, i) => (
                  <span key={i} className="badge badge-neutral text-[10px]">
                    <FlaskConical className="w-2.5 h-2.5" /> {chem}
                  </span>
                ))}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-4 gap-2 mb-4">
                {[
                  { val: `${match.quantity_tons} MT`, label: 'Volume' },
                  { val: `₹${(match.net_savings_inr / 1000).toFixed(0)}K`, label: 'Savings' },
                  { val: `${match.co2_abated_tons}T`, label: 'CO₂ Saved' },
                  { val: `${match.distance_km} km`, label: 'Distance' },
                ].map((stat, i) => (
                  <div key={i} className="text-center p-2 rounded-lg" style={{ background: 'rgba(168,153,138,0.03)' }}>
                    <p className="text-xs font-bold" style={{ color: i === 1 ? 'var(--accent)' : 'var(--text-primary)' }}>{stat.val}</p>
                    <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* CTA — the only prominent accent usage */}
              {match.status !== 'Request Sent' && (
                <button onClick={() => sendProposal(match)} className="btn-primary w-full text-sm">
                  <Send className="w-4 h-4" /> Send Exchange Proposal
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
