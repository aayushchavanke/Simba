'use client';

import React, { useState } from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import { Layers, Database, Code2, CheckCircle2, ChevronDown, ChevronUp, Network, ArrowRight } from 'lucide-react';

export default function OntologyMappingBanner() {
  const { ingestedOntology, activeStream } = useResourceStore();
  const [showDetails, setShowDetails] = useState(false);

  if (!ingestedOntology || !activeStream) return null;

  return (
    <div 
      className="p-4 rounded-xl border animate-slideDown mb-5 text-xs transition-all"
      style={{ 
        background: 'rgba(194, 104, 58, 0.03)', 
        borderColor: 'rgba(194, 104, 58, 0.25)' 
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(194, 104, 58, 0.15)' }}>
            <Layers className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-stone-200">
                Step 3: Standardized EWS Ontology Ingestion Complete
              </span>
              <span className="badge badge-accent text-[10px] font-mono">
                EWC {activeStream.ewc_code}
              </span>
            </div>
            <p className="text-[11px] text-stone-400 mt-0.5">
              Mapped &apos;{activeStream.material_name}&apos; &rarr; European Waste System RDF Triples &amp; Neo4j Neosemantics Knowledge Graph
            </p>
          </div>
        </div>

        <button 
          onClick={() => setShowDetails(!showDetails)}
          className="btn-ghost text-xs px-2.5 py-1.5 flex items-center gap-1 text-stone-300"
        >
          <Code2 className="w-3.5 h-3.5 text-amber-500" />
          <span>{showDetails ? 'Hide RDF & Cypher' : 'View RDF Triples & Cypher'}</span>
          {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expanded RDF Triples and Cypher Code Box */}
      {showDetails && (
        <div className="mt-4 pt-3 border-t space-y-3 animate-fadeIn" style={{ borderColor: 'rgba(168,153,138,0.1)' }}>
          {/* RDF Triples */}
          <div>
            <h5 className="font-mono text-[10px] font-semibold text-amber-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Network className="w-3 h-3" /> Generated RDF Subject-Predicate-Object Triples
            </h5>
            <div className="bg-stone-950/80 p-3 rounded-lg border border-stone-800 font-mono text-[11px] space-y-1 overflow-x-auto">
              {ingestedOntology.rdf_triples.map((triple, idx) => (
                <div key={idx} className="flex items-center gap-2 text-stone-300">
                  <span className="text-amber-300 font-semibold">{triple.subject}</span>
                  <span className="text-stone-500">&rarr;</span>
                  <span className="text-emerald-400">{triple.predicate}</span>
                  <span className="text-stone-500">&rarr;</span>
                  <span className="text-blue-300">{triple.object}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Neo4j Cypher Statement */}
          <div>
            <h5 className="font-mono text-[10px] font-semibold text-amber-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Database className="w-3 h-3" /> Neo4j Neosemantics (n10s) Ingestion Cypher Query
            </h5>
            <pre className="bg-stone-950/80 p-3 rounded-lg border border-stone-800 font-mono text-[10.5px] text-stone-300 overflow-x-auto leading-relaxed">
              {ingestedOntology.neo4j_cypher}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
