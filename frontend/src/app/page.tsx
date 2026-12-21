'use client';

import React, { useState, useEffect } from 'react';
import { useResourceStore } from '@/store/useResourceStore';
import Navbar from '@/components/Navbar';
import CrossIndustrySearch from '@/components/CrossIndustrySearch';
import InteractiveGraphCanvas from '@/components/InteractiveGraphCanvas';
import StreamManager from '@/components/StreamManager';
import SynergyCardsFeed from '@/components/SynergyCardsFeed';
import ExtractionReviewModal from '@/components/ExtractionReviewModal';
import MaterialTransferAgreementModal from '@/components/MaterialTransferAgreementModal';
import OntologyMappingBanner from '@/components/OntologyMappingBanner';
import BuyerBidHistory from '@/components/BuyerBidHistory';
import BuyerMatchFeed from '@/components/BuyerMatchFeed';
import SellerBidInbox from '@/components/SellerBidInbox';
import LocalLoginGate from '@/components/LocalLoginGate';
import ToastContainer from '@/components/ToastContainer';
import { ArrowRight, Factory, Flame, Leaf } from 'lucide-react';
import type { UserRole } from '@/types';

export default function App() {
  const { 
    authUser,
    authReady,
    restoreAuth,
    logout,
    fetchStreamsAndRequests, 
    fetchMatches, 
    fetchDeals, 
    fetchGraph, 
    sellerStreams, 
    buyerRequests, 
    matches,
    synergyCards, 
    activeStream,
    deals
  } = useResourceStore();
  const pricedBidCount = deals.filter((deal) => deal.bid_price_inr_per_ton > 0).length;
  
  const [currentView, setCurrentView] = useState<'exchange' | 'graph' | 'deals'>('exchange');
  const [mounted, setMounted] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  useEffect(() => {
    setMounted(true);
    restoreAuth();
  }, [restoreAuth]);

  useEffect(() => {
    if (!authUser) return;
    fetchStreamsAndRequests();
    fetchMatches();
    fetchDeals();
    fetchGraph();
    useResourceStore.getState().fetchPriceFloors();
    const syncInterval = window.setInterval(() => {
      fetchStreamsAndRequests();
      fetchMatches();
      fetchDeals();
    }, 2000);

    return () => window.clearInterval(syncInterval);
  }, [authUser, fetchStreamsAndRequests, fetchMatches, fetchDeals, fetchGraph]);

  if (!mounted || !authReady) return null;
  if (!authUser && selectedRole) {
    return <LocalLoginGate role={selectedRole} onBack={() => setSelectedRole(null)} />;
  }
  if (!authUser) {
    return (
      <div className="portal-landing">
        <header className="landing-topbar">
          <div className="landing-brand"><span className="landing-mark"><Flame size={19} /></span><strong>SIMBA</strong><span>LOCAL MATERIAL EXCHANGE</span></div>
          <span className="landing-database">SQLite exchange online</span>
        </header>
        <main className="landing-content">
          <p className="landing-kicker">INDUSTRIAL SYMBIOSIS · MIDC NETWORK</p>
          <h1>Choose your side<br />of the exchange.</h1>
          <p className="landing-description">Sign in as a Buyer to post demand and bid, or as a Seller to list material and review offers.</p>
          <div className="portal-choice-grid">
            <button className="portal-choice seller-choice" onClick={() => setSelectedRole('seller')}>
              <span className="portal-choice-icon"><Factory size={22} /></span>
              <span className="portal-choice-label">SELLER PORTAL</span>
              <strong>List material.<br />Choose a bid.</strong>
              <span className="portal-choice-bottom">Sign in to seller workspace <ArrowRight size={17} /></span>
            </button>
            <button className="portal-choice buyer-choice" onClick={() => setSelectedRole('buyer')}>
              <span className="portal-choice-icon"><Leaf size={22} /></span>
              <span className="portal-choice-label">BUYER PORTAL</span>
              <strong>Post a need.<br />Make an offer.</strong>
              <span className="portal-choice-bottom">Sign in to buyer workspace <ArrowRight size={17} /></span>
            </button>
          </div>
        </main>
      </div>
    );
  }

  const portalRole = authUser.role;

  return (
    <div className={`min-h-screen flex flex-col portal-shell ${portalRole === 'buyer' ? 'buyer-portal' : 'seller-portal'}`}>
      <Navbar currentView={currentView} setCurrentView={setCurrentView} onHome={() => { setSelectedRole(null); void logout(); }} />

      {/* Process Pipeline Overview Breadcrumb */}
      <div className="border-b" style={{ borderColor: 'var(--border-default)', background: 'rgba(168,153,138,0.015)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-[11px]">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--status-success)' }} />
            <span className="font-semibold text-stone-200">{portalRole === 'buyer' ? 'Buyer procurement' : 'Seller marketplace'}:</span>
            <span className="text-stone-400 hidden sm:inline">
              {portalRole === 'buyer' ? 'Upload requirement → compare matched sellers → bid above the floor' : 'List material → review economics → choose a buyer bid'}
            </span>
          </div>
          <div className="flex items-center gap-5 text-stone-400">
            <span><strong className="text-stone-200">{portalRole === 'buyer' ? buyerRequests.length : sellerStreams.length}</strong> {portalRole === 'buyer' ? 'Requirements' : 'Seller Listings'}</span>
            <span><strong className="text-stone-200">{portalRole === 'buyer' ? matches.filter((match) => match.buyer_stream_id === activeStream?.id).length : synergyCards.length}</strong> Matches</span>
            <span><strong className="text-stone-200">{pricedBidCount}</strong> Bids</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {portalRole === 'seller' && (
          <div className="animate-fadeIn">
            <CrossIndustrySearch />
          </div>
        )}

        {currentView === 'exchange' && portalRole === 'seller' && (
          <div className="space-y-5 animate-fadeIn">
            <OntologyMappingBanner />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <StreamManager />
              <SynergyCardsFeed />
            </div>
          </div>
        )}

        {currentView === 'exchange' && portalRole === 'buyer' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="buyer-workspace-grid grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-6 items-start">
              <div className="buyer-requirement-panel"><StreamManager /></div>
              <div className="buyer-match-panel"><BuyerMatchFeed /></div>
            </div>
          </div>
        )}

        {currentView === 'graph' && (
          <div className="animate-fadeIn">
            <InteractiveGraphCanvas />
          </div>
        )}

        {currentView === 'deals' && (
          <div className="animate-fadeIn">
            {portalRole === 'seller' ? <SellerBidInbox /> : <BuyerBidHistory />}
          </div>
        )}
      </main>

      {/* Modals for Step 2 & Step 5 */}
      <ExtractionReviewModal />
      {portalRole === 'seller' && <MaterialTransferAgreementModal />}
      <ToastContainer />

      {/* Footer */}
      <footer className="border-t py-4 mt-auto" style={{ borderColor: 'var(--border-default)', background: 'rgba(168,153,138,0.01)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded flex items-center justify-center" style={{ background: 'var(--accent)' }}>
              <Flame className="w-3 h-3 text-white" />
            </div>
            <span className="font-semibold text-stone-300">SIMBA</span>
            <span>• Cross-Industry Industrial Symbiosis &amp; Circular Feedstock Exchange</span>
          </div>
          <span>European Waste System (EWS) Ontology • TOPSIS MCDA Multi-Criteria Matchmaking</span>
        </div>
      </footer>
    </div>
  );
}
