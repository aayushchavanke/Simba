'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { ArrowRight, Factory, Leaf, Send } from 'lucide-react';
import { useResourceStore } from '@/store/useResourceStore';
import type { MatchResult } from '@/types';

const FactoryMap = dynamic(() => import('@/components/FactoryMap'), { ssr: false });

const money = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(value);

export default function BuyerMatchFeed() {
  const { activeStream, matches, priceFloors, submitBid, addToast } = useResourceStore();
  const [bids, setBids] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);
  const buyerMatches = activeStream?.role === 'buyer'
    ? matches.filter((match) => match.buyer_stream_id === activeStream.id)
    : [];

  if (!activeStream || activeStream.role !== 'buyer') {
    return <div className="buyer-empty">Upload a buyer requirement to discover matching seller factories.</div>;
  }

  if (!buyerMatches.length) {
    return <div className="buyer-empty">No seller stream matches this requirement yet. New seller listings appear automatically.</div>;
  }

  const getBid = (match: MatchResult) => Number(bids[match.id] ?? (match.base_price_inr_per_ton + 500));
  const requestBid = async (match: MatchResult) => {
    const bid = getBid(match);
    if (bid <= match.base_price_inr_per_ton) {
      addToast({ type: 'alert', title: 'Bid below required floor', message: `Enter more than ${money(match.base_price_inr_per_ton)} per ton.` });
      return;
    }
    setSubmitting(match.id);
    try {
      await submitBid(match, bid);
      addToast({ type: 'success', title: 'Bid sent to seller', message: `${money(bid)} per ton for ${match.quantity_tons} MT.` });
    } catch (error) {
      addToast({ type: 'alert', title: 'Bid rejected', message: error instanceof Error ? error.message : 'Could not send bid.' });
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <section className="buyer-match-section">
      <div className="portal-section-heading">
        <div>
          <p className="portal-eyebrow buyer-eyebrow">BUYER MATCHES</p>
          <h2>Matches for your requirement</h2>
        </div>
        <span className="portal-count buyer-count">{buyerMatches.length} matches</span>
      </div>
      <p className="price-floor-notice">
        Price source: {priceFloors[0]?.authority_source || 'Local demo schedule'}.
      </p>
      <div className="buyer-match-list">
        {buyerMatches.map((match) => (
          <article className="buyer-match" key={match.id}>
            <header className="buyer-match-top">
              <div>
                <span className="portal-eyebrow buyer-eyebrow">{match.match_score}% MATERIAL FIT · EWC {match.ewc_code}</span>
                <h3>{match.seller_material_name}</h3>
              </div>
              <span className="buyer-volume">{match.quantity_tons} MT available</span>
            </header>
            <div className="buyer-party-line">
              <span><Factory size={15} /> {match.seller_facility}</span>
              <ArrowRight size={16} />
              <span><Leaf size={15} /> {match.buyer_facility}</span>
            </div>
            <p className="buyer-address">{match.seller_address} <span>to</span> {match.buyer_address}</p>
            <div className="buyer-impact-row">
              <div><span>Regulatory floor / ton</span><strong>{money(match.base_price_inr_per_ton)}</strong></div>
              <div><span>Potential CO₂ avoided</span><strong className="buyer-green">{match.co2_abated_tons} t</strong></div>
              <div><span>Estimated route distance</span><strong>{match.distance_km} km</strong></div>
            </div>
            <form className="buyer-bid-row" onSubmit={(event) => { event.preventDefault(); void requestBid(match); }}>
              <label htmlFor={`bid-${match.id}`}>
                Your bid <small>per ton · must exceed floor</small>
              </label>
              <div className="buyer-bid-input">
                <span>₹</span>
                <input
                  id={`bid-${match.id}`}
                  type="number"
                  min={match.base_price_inr_per_ton + 0.01}
                  step="0.01"
                  value={bids[match.id] ?? String(match.base_price_inr_per_ton + 500)}
                  onChange={(event) => setBids((current) => ({ ...current, [match.id]: event.target.value }))}
                />
              </div>
              <button className="buyer-submit" type="submit" disabled={submitting === match.id}>
                <Send size={15} /> {submitting === match.id ? 'Sending…' : 'Send bid to seller'}
              </button>
            </form>
            <p className="buyer-estimate">Offer total at selected volume: <strong>{money(getBid(match) * match.quantity_tons)}</strong></p>
            <FactoryMap
              seller={{ name: match.seller_facility, address: match.seller_address, lat: match.seller_lat, lng: match.seller_lng, kind: 'seller' }}
              buyer={{ name: match.buyer_facility, address: match.buyer_address, lat: match.buyer_lat, lng: match.buyer_lng, kind: 'buyer' }}
              distanceKm={match.distance_km}
            />
          </article>
        ))}
      </div>
    </section>
  );
}
