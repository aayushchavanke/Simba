'use client';

import React, { useState, useCallback } from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { 
  Upload, 
  Plus, 
  Factory, 
  MapPin, 
  Package, 
  X, 
  Loader2, 
  RotateCcw, 
  CheckCircle,
  FileCheck2,
} from 'lucide-react';

export default function StreamManager() {
  const { 
    portalRole,
    sellerStreams, 
    buyerRequests, 
    activeStream, 
    setActiveStream, 
    previewUploadFile, 
    resetAllStreams,
    isUploading 
  } = useResourceStore();

  const [dragActive, setDragActive] = useState(false);

  const role = portalRole || 'seller';
  const streams = role === 'seller' ? sellerStreams : buyerRequests;

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault(); 
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault(); 
    e.stopPropagation(); 
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      await previewUploadFile(e.dataTransfer.files[0]);
    }
  }, [previewUploadFile]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { 
      await previewUploadFile(file); 
      e.target.value = ''; 
    }
  };

  return (
    <div className="card p-5 space-y-5">
      {/* Seller stream header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-default)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-subtle)' }}>
            <Package className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {role === 'seller' ? 'List available material' : 'Post material requirement'}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {streams.length} {role === 'seller' ? 'seller listings' : 'buyer requirements'} in the local exchange
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {role === 'seller' && <button 
            onClick={resetAllStreams}
            title="Restore default demo data"
            className="p-1.5 rounded-lg border border-stone-800 hover:bg-stone-800/60 text-stone-400 hover:text-stone-200 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>}
        </div>
      </div>

      {/* Upload Zone (DOCX, PDF, CSV, XLSX, TXT) */}
      <div 
        onDragEnter={handleDrag} 
        onDragLeave={handleDrag} 
        onDragOver={handleDrag} 
        onDrop={handleDrop}
        className={`upload-zone ${dragActive ? 'drag-active' : ''}`}
      >
        <input 
          type="file" 
          accept=".docx,.doc,.pdf,.csv,.xlsx,.xls,.txt" 
          onChange={handleFileSelect} 
          className="hidden" 
          id="file-upload" 
        />
        
        {isUploading ? (
          <div className="flex flex-col items-center gap-3 py-3">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--accent)' }} />
            <p className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
              Extracting entities via NLP pipeline...
            </p>
            <p className="text-xs text-stone-400">
              Parsing physicochemical assay, volume &amp; geolocation for Step 2 Review
            </p>
          </div>
        ) : (
          <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-3 py-2">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-subtle)' }}>
              <Upload className="w-6 h-6" style={{ color: 'var(--accent)' }} />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Drop a <span className="text-amber-400">Word (.docx)</span>, PDF, CSV or XLSX {role === 'seller' ? 'material manifest' : 'buyer requirement'} here
              </p>
              <p className="text-xs text-stone-400 mt-1">
                or <span style={{ color: 'var(--accent)', textDecoration: 'underline' }}>browse from computer</span> • Triggers NLP Entity Extraction
              </p>
            </div>
          </label>
        )}
      </div>

      {/* Active Registered Streams List */}
      {streams.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              {role === 'seller' ? 'Your material listings' : 'Your posted requirements'}
            </h4>
            <span className="text-[11px] text-stone-400">{role === 'seller' ? 'Select a listing to review channels' : 'Select a requirement to view seller matches'}</span>
          </div>

          <div className="space-y-2.5">
            {streams.map((stream) => {
              const isSelected = activeStream?.id === stream.id;
              return (
                <div 
                  key={stream.id} 
                  onClick={() => setActiveStream(stream)}
                  className={`p-4 rounded-xl cursor-pointer transition-all border stream-row ${isSelected ? `stream-row-selected ${role === 'buyer' ? 'buyer-stream-selected' : 'seller-stream-selected'}` : 'hover:border-stone-700 bg-stone-900/30 border-stone-800'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h5 className="text-sm font-bold text-stone-100 truncate">
                          {stream.material_name}
                        </h5>
                        <span className="badge badge-accent text-[10px] font-mono">
                          EWC {stream.ewc_code}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-400">
                        <span className="flex items-center gap-1 truncate">
                          <Factory className="w-3 h-3 text-stone-400" /> {stream.facility_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-stone-400" /> {stream.location}
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-stone-200">
                          <Package className="w-3 h-3 text-amber-500" /> {stream.quantity_tons} MT/mo
                        </span>
                        {stream.base_price_inr_per_ton ? (
                          <span className="font-medium text-stone-300">Floor ₹{stream.base_price_inr_per_ton.toLocaleString('en-IN')}/ton</span>
                        ) : null}
                      </div>
                    </div>

                    {isSelected && (
                      <span className="badge badge-success text-[10px] shrink-0">
                        Active Stream
                      </span>
                    )}
                  </div>

                  {/* Chemical constituents tags */}
                  {stream.chemical_constituents && stream.chemical_constituents.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {stream.chemical_constituents.slice(0, 4).map((chem, idx) => (
                        <span key={idx} className="badge badge-neutral text-[10px]">
                          {chem}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
