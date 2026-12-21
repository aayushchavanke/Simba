'use client';

import React from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { 
  Award, 
  Leaf, 
  Truck, 
  IndianRupee, 
  Send, 
  CheckCircle2, 
  Wind, 
  FlaskConical, 
  ShieldCheck, 
  Lock,
  ArrowRight,
  TrendingUp,
  Sliders
} from 'lucide-react';

export default function SynergyCardsFeed() {
  const { synergyCards, activeStream, isLoading } = useResourceStore();

  if (isLoading) {
    return (
      <div className="card p-8 flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--border-strong)', borderTopColor: 'var(--accent)' }} />
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Executing TOPSIS MCDA Multi-Criteria Matchmaking...
        </p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Evaluating Chemical Overlaps, OSRM Road Distances &amp; LCA Net CO2 Abatement
        </p>
      </div>
    );
  }

  if (!activeStream || synergyCards.length === 0) {
    return (
      <div className="card p-6 flex flex-col items-center justify-center text-center py-14">
        <div className="w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center" style={{ background: 'rgba(168,153,138,0.04)' }}>
          <Wind className="w-7 h-7" style={{ color: 'var(--text-muted)' }} />
        </div>
        <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          No Active Synergy Stream Selected
        </h4>
        <p className="text-xs max-w-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Upload a test manifest (DOCX, PDF, CSV, XLSX) or select a sample manifest to generate ranked TOPSIS synergy cards.
        </p>
      </div>
    );
  }

  return (
    <div className="card p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--bg-elevated)' }}>
            <Award className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Ranked Material Matches
              </h3>
              <span className="badge badge-neutral text-[10px]">
                {synergyCards.length} Viable Channels
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Active Stream: <strong className="text-stone-200">{activeStream.material_name}</strong> ({activeStream.quantity_tons} MT/mo)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-stone-400">
          <Sliders className="w-3.5 h-3.5 text-stone-500" />
          <span className="text-[11px]">TOPSIS Weighted Criteria</span>
        </div>
      </div>

      {/* Cards List */}
      <div className="space-y-4 stagger-children">
        {synergyCards.map((card) => (
          <div 
            key={card.id} 
            className="p-5 rounded-xl transition-all border text-xs"
            style={{ 
              background: 'rgba(168,153,138,0.02)', 
              borderColor: 'var(--border-default)' 
            }}
          >
            {/* Top Bar: Rank, TOPSIS Score & Identity Shield */}
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2.5">
                <div 
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-bold font-mono text-xs"
                  style={{ background: 'var(--accent-subtle)', color: 'var(--accent)', border: '1px solid rgba(194, 104, 58, 0.2)' }}
                >
                  #{card.rank}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                      {card.viability_percentage}% Viability Score
                    </span>
                    <span className="badge badge-neutral font-mono text-[10px]">
                      C* {card.topsis_closeness_ratio}
                    </span>
                  </div>
                  <span className="text-[10px] text-stone-400">
                    TOPSIS Closeness Relative to Ideal Solution
                  </span>
                </div>
              </div>

              {/* Identity Protection Badge */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-stone-900 border border-stone-800 text-[11px] text-stone-300">
                <Lock className="w-3 h-3 text-amber-500" />
                <span className="font-medium">{card.partner_anonymized_id}</span>
              </div>
            </div>

            {/* Target Application & Secondary Demand */}
            <div className="p-3 rounded-lg mb-3.5" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  Target Off-Take Application &amp; Sector
                </span>
                <span className="badge badge-info text-[10px]">{card.partner_industry}</span>
              </div>
              <p className="text-sm font-semibold text-stone-200">{card.partner_required_term}</p>
              <p className="text-[11px] text-stone-400 mt-0.5">{card.partner_application}</p>
            </div>

            {/* MCDA Multi-Criteria Breakdown Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2 mb-3.5">
              <div className="p-2.5 rounded-lg text-center bg-stone-900/70 border border-stone-800/80">
                <span className="text-[10px] text-stone-400 block mb-0.5">Estimated Net Savings</span>
                <span className="font-bold text-xs text-amber-400">₹{(card.net_savings_inr / 1000).toFixed(0)}K</span>
              </div>

              <div className="p-2.5 rounded-lg text-center bg-stone-900/70 border border-stone-800/80">
                <span className="text-[10px] text-stone-400 block mb-0.5">CO₂ Avoided</span>
                <span className="font-bold text-xs text-emerald-400">+{card.co2_avoided_tons} T</span>
              </div>

              <div className="p-2.5 rounded-lg text-center bg-stone-900/70 border border-stone-800/80">
                <span className="text-[10px] text-stone-400 block mb-0.5">Chemical Match</span>
                <span className="font-bold text-xs text-amber-400">{card.chemical_compatibility_score}%</span>
              </div>

              <div className="p-2.5 rounded-lg text-center bg-stone-900/70 border border-stone-800/80">
                <span className="text-[10px] text-stone-400 block mb-0.5">Distance (OSRM)</span>
                <span className="font-bold text-xs text-stone-200">{card.distance_km} km</span>
              </div>

              <div className="p-2.5 rounded-lg text-center bg-stone-900/70 border border-stone-800/80">
                <span className="text-[10px] text-stone-400 block mb-0.5">Freight Cost</span>
                <span className="font-bold text-xs text-stone-200">₹{(card.freight_cost_inr / 1000).toFixed(0)}K</span>
              </div>
            </div>

            {/* Buyer bids arrive in the seller bid desk. */}
            <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border-default)' }}>
              <span className="text-[10px] text-stone-400 flex items-center gap-1 font-mono">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                Cert: {card.chain_of_custody_cert}
              </span>
              <span className="seller-awaiting-bid">Buyers can bid above the listed base price</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
