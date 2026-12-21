'use client';

import { useResourceStore } from '@/store/useResourceStore';

const money = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(value);

export default function BuyerBidHistory() {
  const { deals } = useResourceStore();
  const submittedBids = deals.filter((deal) => deal.bid_price_inr_per_ton > 0);
  const legacyDeals = deals.filter((deal) => deal.bid_price_inr_per_ton <= 0);

  return (
    <section className="buyer-bid-history">
      <div className="portal-section-heading">
        <div>
          <p className="portal-eyebrow buyer-eyebrow">BUYER ACTIVITY</p>
          <h2>Submitted bids</h2>
        </div>
        <span className="portal-count buyer-count">{submittedBids.length} bids</span>
      </div>
      {submittedBids.length === 0 ? (
        <div className="buyer-empty">Bids you submit for a seller match will be tracked here.</div>
      ) : (
        <div className="buyer-submitted-list">
          {submittedBids.map((bid) => (
            <article className="buyer-submitted-bid" key={bid.order_id}>
              <div><strong>{bid.material_name}</strong><span>{bid.seller_name} · {bid.order_id}</span></div>
              <div><strong>{money(bid.bid_price_inr_per_ton)} / ton</strong><span>{bid.quantity_tons} MT · {money(bid.deal_value_inr)} total</span></div>
              <span className={`bid-status ${bid.status === 'Contract Signed' ? 'bid-status-accepted' : ''}`}>{bid.status}</span>
            </article>
          ))}
        </div>
      )}
      {legacyDeals.length > 0 && (
        <div className="seller-bid-history">
          <h3>Previous agreements</h3>
          {legacyDeals.map((deal) => (
            <div key={deal.order_id} className="seller-history-row">
              <span>{deal.material_name} · {deal.seller_name}</span>
              <span>{deal.status}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
