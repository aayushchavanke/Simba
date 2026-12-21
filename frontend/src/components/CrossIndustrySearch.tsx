'use client';

import React, { useState } from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { Search, ArrowRight, FlaskConical, ChevronRight, X } from 'lucide-react';

export default function CrossIndustrySearch() {
  const { translateTerm, translation } = useResourceStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    setIsSearching(true);
    await translateTerm(searchTerm);
    setIsSearching(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const quickTerms = ['Sugarcane Bagasse', 'Coal Fly Ash', 'Spent Grain', 'Phosphogypsum', 'Blast Furnace Slag'];

  return (
    <div className="card p-5">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-subtle)' }}>
          <FlaskConical className="w-4 h-4" style={{ color: 'var(--accent)' }} />
        </div>
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Cross-Industry Translator</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Translate material names across industries via knowledge graph</p>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter a material name (e.g., Sugarcane Bagasse)..."
            className="input-field pl-10 pr-4"
          />
        </div>
        <button onClick={handleSearch} disabled={!searchTerm.trim() || isSearching} className="btn-primary whitespace-nowrap">
          {isSearching ? (
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              Translating...
            </span>
          ) : (
            <>Translate <ArrowRight className="w-4 h-4" /></>
          )}
        </button>
      </div>

      {/* Quick Terms */}
      <div className="flex flex-wrap gap-2 mt-3">
        {quickTerms.map((term) => (
          <button
            key={term}
            onClick={() => { setSearchTerm(term); translateTerm(term); }}
            className="text-[11px] px-3 py-1.5 rounded-md cursor-pointer transition-all"
            style={{
              background: 'rgba(168,153,138,0.04)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-default)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(194,104,58,0.3)';
              e.currentTarget.style.color = 'var(--accent)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-default)';
              e.currentTarget.style.color = 'var(--text-secondary)';
            }}
          >
            {term}
          </button>
        ))}
      </div>

      {/* Results */}
      {translation && (
        <div className="mt-5 pt-5 animate-fadeIn" style={{ borderTop: '1px solid var(--border-default)' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                &quot;{translation.source_term}&quot;
              </span>
              <span className="badge badge-neutral">{translation.source_industry}</span>
            </div>
            <span className="badge badge-accent">EWC {translation.ewc_code}</span>
          </div>

          {/* Chemical Bridge */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {translation.chemical_bridge.map((chem, i) => (
              <span key={i} className="badge badge-neutral text-[10px]">{chem}</span>
            ))}
          </div>

          {/* Targets */}
          <div className="grid gap-2">
            {translation.target_terms.map((target, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 rounded-lg transition-all group"
                style={{
                  background: 'rgba(168,153,138,0.02)',
                  border: '1px solid var(--border-default)',
                }}
              >
                <ChevronRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--accent)' }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{target.buyer_term}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{target.buyer_industry}</div>
                </div>
                <span className="text-[10px] px-2 py-1 rounded shrink-0" style={{ color: 'var(--text-muted)', background: 'rgba(168,153,138,0.04)' }}>
                  {target.target_application}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
