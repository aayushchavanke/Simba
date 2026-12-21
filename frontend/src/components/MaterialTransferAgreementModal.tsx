'use client';

import React, { useState } from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { 
  FileCheck, 
  X, 
  ShieldCheck, 
  Truck, 
  Leaf, 
  IndianRupee, 
  Check, 
  Send, 
  Lock,
  Building2,
  Calendar,
  Award
} from 'lucide-react';

export default function MaterialTransferAgreementModal() {
  const { activeMTA, setActiveMTA, activeStream, signAndExecuteMTA } = useResourceStore();
  const [signing, setSigning] = useState(false);
  const [authorizedBy, setAuthorizedBy] = useState('Plant Sustainability Director');
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  if (!activeMTA || !activeStream) return null;

  const handleSign = async () => {
    setSigning(true);
    try {
      await signAndExecuteMTA(activeMTA, activeStream);
    } finally {
      setSigning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div 
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border shadow-2xl p-6 sm:p-7 text-stone-200"
        style={{ background: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-default)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(194, 104, 58, 0.15)', border: '1px solid rgba(194, 104, 58, 0.3)' }}>
              <FileCheck className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  Standardized Material Transfer Agreement (MTA)
                </h3>
                <span className="badge badge-accent text-[10px] font-mono">
                  {activeMTA.agreement_reference}
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Circular Feedstock Bilateral Transfer Agreement • Governing Law: Circular Economy & Resource Exchange Guidelines
              </p>
            </div>
          </div>
          <button 
            onClick={() => setActiveMTA(null)}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Counterparty Identity Protection Notice */}
        <div className="mt-4 p-3 rounded-xl flex items-center gap-2.5 text-xs" style={{ background: 'rgba(122, 143, 168, 0.08)', border: '1px solid rgba(122, 143, 168, 0.2)' }}>
          <Lock className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <span className="font-semibold text-blue-300">Commercial Identity Shield Active: </span>
            <span style={{ color: 'var(--text-secondary)' }}>Direct corporate entity details will be unmasked upon bilateral digital sign-off and token generation.</span>
          </div>
        </div>

        {/* Core Deal Ledger Summary */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl text-center" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
            <div className="flex items-center justify-center gap-1 text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
              <Truck className="w-3 h-3" /> Allocated Volume
            </div>
            <p className="text-base font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
              {activeMTA.allocated_quantity_tons} MT
            </p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>EWC {activeMTA.ewc_code}</p>
          </div>

          <div className="p-3 rounded-xl text-center" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
            <div className="flex items-center justify-center gap-1 text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
              <Leaf className="w-3 h-3 text-emerald-400" /> CO₂ Avoided
            </div>
            <p className="text-base font-bold font-mono text-emerald-400">
              {activeMTA.certified_co2_reduction_tco2e} T
            </p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Certified Scope 3</p>
          </div>

          <div className="p-3 rounded-xl text-center" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
            <div className="flex items-center justify-center gap-1 text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
              <Truck className="w-3 h-3" /> Freight Distance
            </div>
            <p className="text-base font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
              {activeMTA.transport_distance_km} km
            </p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>OSRM Route Verified</p>
          </div>

          <div className="p-3 rounded-xl text-center" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
            <div className="flex items-center justify-center gap-1 text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
              <IndianRupee className="w-3 h-3 text-amber-400" /> Economic Value
            </div>
            <p className="text-base font-bold font-mono text-amber-400">
              ₹{(activeMTA.economic_value_inr / 1000).toFixed(0)}K
            </p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Net Savings Generated</p>
          </div>
        </div>

        {/* Facilities Breakdown */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
            <div className="flex items-center gap-2 mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              <Building2 className="w-3.5 h-3.5 text-amber-500" /> Party A: Generator / Producer
            </div>
            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{activeMTA.generator_name}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Material: <span className="font-semibold text-stone-200">{activeMTA.generator_material}</span></p>
            <span className="badge badge-neutral text-[10px] mt-2">PIN ID: {activeMTA.generator_anonymized_id}</span>
          </div>

          <div className="p-3.5 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
            <div className="flex items-center gap-2 mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              <Building2 className="w-3.5 h-3.5 text-emerald-500" /> Party B: Secondary Off-Taker
            </div>
            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{activeMTA.off_taker_anonymized_id}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Target Application: <span className="font-semibold text-stone-200">{activeMTA.off_taker_application}</span></p>
            <span className="badge badge-success text-[10px] mt-2">Verified Viability Match</span>
          </div>
        </div>

        {/* Quality Tolerances & Physicochemical Clauses */}
        <div className="mt-4 p-3.5 rounded-xl text-xs" style={{ background: 'rgba(168,153,138,0.02)', border: '1px solid var(--border-default)' }}>
          <h4 className="font-semibold uppercase tracking-wider text-[11px] mb-2 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
            <Award className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} /> Physicochemical Specifications & Quality Guarantees
          </h4>
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 rounded-lg bg-stone-900/60 border border-stone-800">
              <span className="text-[10px] text-stone-400 block">Max Moisture</span>
              <span className="font-mono font-semibold text-stone-200">{activeMTA.quality_tolerances.max_moisture_percentage}</span>
            </div>
            <div className="p-2 rounded-lg bg-stone-900/60 border border-stone-800">
              <span className="text-[10px] text-stone-400 block">pH Range</span>
              <span className="font-mono font-semibold text-stone-200">{activeMTA.quality_tolerances.ph_range}</span>
            </div>
            <div className="p-2 rounded-lg bg-stone-900/60 border border-stone-800">
              <span className="text-[10px] text-stone-400 block">Physical State</span>
              <span className="font-semibold text-stone-200 truncate block">{activeMTA.quality_tolerances.physical_state}</span>
            </div>
          </div>
        </div>

        {/* Legal Terms & Conditions */}
        <div className="mt-4 p-3.5 rounded-xl text-xs space-y-1.5" style={{ background: 'rgba(168,153,138,0.02)', border: '1px solid var(--border-default)' }}>
          <h4 className="font-semibold uppercase tracking-wider text-[11px] mb-2 text-stone-400">
            Standard Circular Transfer Clauses
          </h4>
          {activeMTA.legal_clauses.map((clause, idx) => (
            <div key={idx} className="flex items-start gap-2 text-[11px] text-stone-300">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500/80 shrink-0 mt-0.5" />
              <span>{clause}</span>
            </div>
          ))}
        </div>

        {/* Digital Sign-off Authorization */}
        <div className="mt-4 p-3.5 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={acceptedTerms} 
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="rounded border-stone-700 text-amber-600 focus:ring-amber-500"
              />
              <span className="text-stone-300 text-[11px]">I confirm authorization for digital title transfer & chain-of-custody logging</span>
            </label>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-[11px] text-stone-400">Signatory:</span>
            <input 
              className="input-field text-xs py-1.5 px-2.5 w-full sm:w-48"
              value={authorizedBy}
              onChange={(e) => setAuthorizedBy(e.target.value)}
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="mt-5 pt-4 border-t flex items-center justify-end gap-3" style={{ borderColor: 'var(--border-default)' }}>
          <button 
            onClick={() => setActiveMTA(null)}
            className="btn-secondary text-xs"
          >
            Close
          </button>
          <button 
            onClick={handleSign}
            disabled={signing || !acceptedTerms}
            className="btn-primary text-sm shadow-xl"
          >
            {signing ? (
              <span>Signing & Generating Chain of Custody Waybill...</span>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Sign & Execute Material Transfer Agreement
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
