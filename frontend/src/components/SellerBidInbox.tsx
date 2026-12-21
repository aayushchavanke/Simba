'use client';

import { Award, Check, TrendingUp } from 'lucide-react';
import { useResourceStore } from '@/store/useResourceStore';

const money = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(value);

export default function SellerBidInbox() {
  const { deals, updateDealStatus } = useResourceStore();
  const pricedBids = deals.filter((deal) => deal.bid_price_inr_per_ton > 0);
  const pending = pricedBids.filter((deal) => deal.status === 'Proposal Sent');
  const highestBid = pending[0];

  return (
    <section className="seller-bids">
      <div className="portal-section-heading">
        <div>
          <p className="portal-eyebrow seller-eyebrow">SELLER BID DESK</p>
          <h2>Buyer offers</h2>
          <p>Offers are ranked by bid per ton. Accept one offer to close the other pending bids on that listing.</p>
        </div>
        {highestBid && (
          <button className="seller-highest-action" onClick={() => updateDealStatus(highestBid.order_id, 'Contract Signed')}>
            <Award size={16} /> Accept highest · {money(highestBid.bid_price_inr_per_ton)}/ton
          </button>
        )}
      </div>

      {pending.length === 0 ? (
        <div className="seller-bid-empty">No buyer bids yet. New offers will appear here automatically.</div>
      ) : (
        <div className="seller-bid-list">
          {pending.map((bid, index) => (
            <article className={`seller-bid ${index === 0 ? 'seller-bid-leading' : ''}`} key={bid.order_id}>
              <div className="seller-bid-rank">{index === 0 ? <TrendingUp size={17} /> : `#${index + 1}`}</div>
              <div className="seller-bid-main">
                <div className="seller-bid-title">
                  <strong>{bid.buyer_name}</strong>
                  {index === 0 && <span className="seller-leading-tag">HIGHEST</span>}
                </div>
                <p>{bid.material_name} · {bid.quantity_tons} MT · {bid.order_id}</p>
              </div>
              <div className="seller-bid-price">
                <strong>{money(bid.bid_price_inr_per_ton)}<small> / ton</small></strong>
                <span>{money(bid.deal_value_inr)} total</span>
                <span>floor {money(bid.base_price_inr_per_ton)} / ton</span>
                <span className="seller-bid-premium">+{money(bid.bid_price_inr_per_ton - bid.base_price_inr_per_ton)} / ton above floor</span>
              </div>
              <button className="seller-accept" onClick={() => updateDealStatus(bid.order_id, 'Contract Signed')}>
                <Check size={15} /> Choose bid
              </button>
            </article>
          ))}
        </div>
      )}

      {deals.some((deal) => deal.status !== 'Proposal Sent') && (
        <div className="seller-bid-history">
          <h3>Decision history</h3>
          {deals.filter((deal) => deal.status !== 'Proposal Sent').map((deal) => (
            <div key={deal.order_id} className="seller-history-row">
              <span>{deal.buyer_name} · {deal.bid_price_inr_per_ton > 0 ? `${money(deal.bid_price_inr_per_ton)}/ton` : 'Legacy agreement'}</span>
              <span className={deal.status === 'Contract Signed' ? 'seller-history-accepted' : ''}>{deal.status}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
