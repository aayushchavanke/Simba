'use client';

import React, { useState, useEffect } from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { 
  CheckCircle2, 
  X, 
  Sparkles, 
  FileText, 
  Layers, 
  FlaskConical, 
  MapPin, 
  Scale, 
  ArrowRight,
  ShieldCheck,
  Edit3
} from 'lucide-react';

export default function ExtractionReviewModal() {
  const { extractionReview, setExtractionReview, confirmIngestion, isLoading } = useResourceStore();
  const [formData, setFormData] = useState({
    material_name: '',
    physical_state: '',
    facility_name: '',
    industry_sector: '',
    quantity_tons: 250,
    location: '',
    street_address: '',
    ph_level: 7.0,
    moisture_percent: 25.0,
    ewc_code: '',
    ewc_description: ''
  });

  useEffect(() => {
    if (extractionReview) {
      setFormData({
        material_name: extractionReview.material_name,
        physical_state: extractionReview.physical_state,
        facility_name: extractionReview.facility_name,
        industry_sector: extractionReview.industry_sector,
        quantity_tons: extractionReview.quantity_tons,
        location: extractionReview.location,
        street_address: extractionReview.street_address || '',
        ph_level: extractionReview.ph_level,
        moisture_percent: extractionReview.moisture_percent,
        ewc_code: extractionReview.ewc_code,
        ewc_description: extractionReview.ewc_description
      });
    }
  }, [extractionReview]);

  if (!extractionReview) return null;

  const handleConfirm = async () => {
    await confirmIngestion({
      ...extractionReview,
      ...formData,
      quantity_tons: Number(formData.quantity_tons),
      ph_level: Number(formData.ph_level),
      moisture_percent: Number(formData.moisture_percent)
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div 
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl p-6 sm:p-7"
        style={{ background: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-default)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(122, 158, 110, 0.15)', border: '1px solid rgba(122, 158, 110, 0.3)' }}>
              <Sparkles className="w-5 h-5" style={{ color: 'var(--status-success)' }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  Step 2: NLP Entity Extraction & Normalization Review
                </h3>
                <span className="badge badge-success text-[11px]">
                  <ShieldCheck className="w-3 h-3" /> {Math.round((extractionReview.confidence_score || 0.96) * 100)}% Confidence
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Source Document: <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{extractionReview.source_document}</span> • Verify extracted parameters before EWS ontology ingestion
              </p>
            </div>
          </div>
          <button 
            onClick={() => setExtractionReview(null)}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Verifiable Extraction Snippets */}
        <div className="mt-5 p-4 rounded-xl" style={{ background: 'rgba(168,153,138,0.03)', border: '1px solid var(--border-default)' }}>
          <h4 className="text-xs font-semibold uppercase tracking-wider mb-2.5 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
            <FileText className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} /> Parsed Document Entities & Evidence
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {extractionReview.snippets?.map((snip, i) => (
              <div key={i} className="p-2.5 rounded-lg text-xs" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium" style={{ color: 'var(--text-muted)' }}>{snip.label}</span>
                  <span className="font-mono text-[10px]" style={{ color: 'var(--status-success)' }}>
                    {Math.round(snip.confidence * 100)}% match
                  </span>
                </div>
                <div className="font-semibold text-[13px]" style={{ color: 'var(--text-primary)' }}>
                  {snip.extracted_value}
                </div>
                <div className="text-[10px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                  {snip.source_context}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Editable Form Controls */}
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <Edit3 className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} /> Parameter Verification & Calibration
            </h4>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Click to adjust any parameter if needed</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="text-xs mb-1 block font-medium" style={{ color: 'var(--text-secondary)' }}>Material Stream Entity</label>
              <input 
                className="input-field font-semibold"
                value={formData.material_name}
                onChange={(e) => setFormData({ ...formData, material_name: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs mb-1 block font-medium" style={{ color: 'var(--text-secondary)' }}>Physical State / Rheology</label>
              <input 
                className="input-field"
                value={formData.physical_state}
                onChange={(e) => setFormData({ ...formData, physical_state: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs mb-1 block font-medium" style={{ color: 'var(--text-secondary)' }}>Monthly Volume (Tons/Month)</label>
              <input 
                className="input-field font-mono"
                type="number"
                value={formData.quantity_tons}
                onChange={(e) => setFormData({ ...formData, quantity_tons: parseFloat(e.target.value) || 0 })}
              />
            </div>

            <div>
              <label className="text-xs mb-1 block font-medium" style={{ color: 'var(--text-secondary)' }}>Generating Facility / Company</label>
              <input 
                className="input-field"
                value={formData.facility_name}
                onChange={(e) => setFormData({ ...formData, facility_name: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs mb-1 block font-medium" style={{ color: 'var(--text-secondary)' }}>Facility Geolocation / PIN</label>
              <input 
                className="input-field"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs mb-1 block font-medium" style={{ color: 'var(--text-secondary)' }}>Factory / MIDC Address</label>
              <input
                className="input-field"
                value={formData.street_address}
                onChange={(e) => setFormData({ ...formData, street_address: e.target.value })}
                placeholder="Plot number, MIDC area, city, state"
              />
            </div>

            <div>
              <label className="text-xs mb-1 block font-medium" style={{ color: 'var(--text-secondary)' }}>pH Level (Acidity/Alkalinity)</label>
              <input 
                className="input-field font-mono"
                type="number"
                step="0.1"
                min="0"
                max="14"
                value={formData.ph_level}
                onChange={(e) => setFormData({ ...formData, ph_level: parseFloat(e.target.value) || 7.0 })}
              />
            </div>

            <div>
              <label className="text-xs mb-1 block font-medium" style={{ color: 'var(--text-secondary)' }}>Moisture Content (%)</label>
              <input 
                className="input-field font-mono"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={formData.moisture_percent}
                onChange={(e) => setFormData({ ...formData, moisture_percent: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          {/* EWS Ontology Mapping Badge */}
          <div className="p-3.5 rounded-xl flex items-center justify-between" style={{ background: 'rgba(194, 104, 58, 0.06)', border: '1px solid rgba(194, 104, 58, 0.2)' }}>
            <div className="flex items-center gap-3">
              <Layers className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Standardized EWS Ontology Code: <span className="font-mono text-amber-400">EWC {formData.ewc_code}</span>
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {formData.ewc_description}
                </p>
              </div>
            </div>
            <span className="badge badge-accent">Step 3 Ready</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 pt-4 border-t flex items-center justify-end gap-3" style={{ borderColor: 'var(--border-default)' }}>
          <button 
            onClick={() => setExtractionReview(null)}
            className="btn-secondary text-xs"
          >
            Cancel
          </button>
          <button 
            onClick={handleConfirm}
            disabled={isLoading || !formData.material_name}
            className="btn-primary text-sm shadow-lg"
          >
            {isLoading ? (
              <span>Mapping to RDF Graph & Running TOPSIS...</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Confirm & Ingest to EWS Knowledge Graph
                <ArrowRight className="w-4 h-4 ml-1" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
