import { create } from 'zustand';
import { 
  MaterialStream, 
  MatchResult, 
  ProposalOrder, 
  KnowledgeGraphData,
  CrossIndustryTranslation,
  SampleFile,
  ExtractionReviewResult,
  OntologyIngestionResult,
  SynergyCard,
  MaterialTransferAgreementModalData,
  RegulatoryPriceFloor,
  AuthUser
} from '@/types';

interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'alert';
  title: string;
  message: string;
}

interface ExchangeStore {
  authUser: AuthUser | null;
  authReady: boolean;
  portalRole: 'seller' | 'buyer' | null;
  priceFloors: RegulatoryPriceFloor[];
  sellerStreams: MaterialStream[];
  buyerRequests: MaterialStream[];
  sampleFiles: SampleFile[];
  extractionReview: ExtractionReviewResult | null;
  ingestedOntology: OntologyIngestionResult | null;
  synergyCards: SynergyCard[];
  activeStream: MaterialStream | null;
  activeMTA: MaterialTransferAgreementModalData | null;
  matches: MatchResult[];
  deals: ProposalOrder[];
  knowledgeGraph: KnowledgeGraphData | null;
  translation: CrossIndustryTranslation | null;
  isLoading: boolean;
  isUploading: boolean;
  toasts: ToastMessage[];

  // Actions
  setActiveStream: (stream: MaterialStream | null) => void;
  restoreAuth: () => Promise<void>;
  login: (email: string, password: string, role: 'seller' | 'buyer') => Promise<void>;
  logout: () => Promise<void>;
  setPortalRole: (role: 'seller' | 'buyer' | null) => void;
  setExtractionReview: (review: ExtractionReviewResult | null) => void;
  setActiveMTA: (mta: MaterialTransferAgreementModalData | null) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  
  fetchSampleFiles: () => Promise<void>;
  previewSampleFile: (filename: string) => Promise<void>;
  previewUploadFile: (file: File) => Promise<void>;
  confirmIngestion: (payload: Partial<ExtractionReviewResult>) => Promise<OntologyIngestionResult>;
  fetchSynergyCards: (streamId: string) => Promise<void>;
  generateMTA: (card: SynergyCard, stream: MaterialStream) => Promise<MaterialTransferAgreementModalData>;
  signAndExecuteMTA: (mta: MaterialTransferAgreementModalData, stream: MaterialStream) => Promise<ProposalOrder>;
  resetAllStreams: () => Promise<void>;

  sendProposal: (match: MatchResult) => Promise<ProposalOrder>;
  submitBid: (match: MatchResult, bidPrice: number) => Promise<ProposalOrder>;
  updateDealStatus: (orderId: string, status: ProposalOrder['status']) => Promise<void>;
  fetchStreamsAndRequests: () => Promise<void>;
  fetchMatches: () => Promise<void>;
  fetchDeals: () => Promise<void>;
  fetchPriceFloors: () => Promise<void>;
  fetchGraph: () => Promise<void>;
  translateTerm: (term: string) => Promise<void>;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const SESSION_KEY = 'simba.local.session';

function apiFetch(url: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = typeof window === 'undefined' ? null : window.sessionStorage.getItem(SESSION_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(url, { ...init, headers });
}

export const useResourceStore = create<ExchangeStore>((set, get) => ({
  authUser: null,
  authReady: false,
  portalRole: null,
  priceFloors: [],
  sellerStreams: [],
  buyerRequests: [],
  sampleFiles: [],
  extractionReview: null,
  ingestedOntology: null,
  synergyCards: [],
  activeStream: null,
  activeMTA: null,
  matches: [],
  deals: [],
  knowledgeGraph: null,
  translation: null,
  isLoading: false,
  isUploading: false,
  toasts: [],

  restoreAuth: async () => {
    const token = window.sessionStorage.getItem(SESSION_KEY);
    if (!token) {
      set({ authReady: true });
      return;
    }
    try {
      const res = await apiFetch(`${API_BASE}/api/auth/me`);
      if (!res.ok) throw new Error('Session expired');
      const user: AuthUser = await res.json();
      set({ authUser: user, portalRole: user.role, authReady: true });
    } catch {
      window.sessionStorage.removeItem(SESSION_KEY);
      set({ authUser: null, portalRole: null, authReady: true });
    }
  },

  login: async (email, password, role) => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role })
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.detail || 'Sign-in failed');
    window.sessionStorage.setItem(SESSION_KEY, payload.access_token);
    set({ authUser: payload.user, portalRole: payload.user.role, authReady: true });
  },

  logout: async () => {
    try {
      await apiFetch(`${API_BASE}/api/auth/logout`, { method: 'POST' });
    } finally {
      window.sessionStorage.removeItem(SESSION_KEY);
      set({ authUser: null, portalRole: null, activeStream: null, extractionReview: null, activeMTA: null });
    }
  },

  setActiveStream: (stream) => {
    set({ activeStream: stream });
    if (stream?.role === 'seller') {
      get().fetchSynergyCards(stream.id);
    } else if (stream?.role === 'buyer') {
      get().fetchMatches();
    }
  },

  setPortalRole: (portalRole) => {
    set({ portalRole, activeStream: null, synergyCards: [] });
    get().fetchStreamsAndRequests();
    get().fetchMatches();
    get().fetchDeals();
    get().fetchPriceFloors();
  },

  setExtractionReview: (review) => set({ extractionReview: review }),
  setActiveMTA: (mta) => set({ activeMTA: mta }),

  addToast: (toast) => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({ toasts: [{ id, ...toast }, ...state.toasts.slice(0, 3)] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 4500);
  },

  removeToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },

  fetchSampleFiles: async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/sample-files`);
      if (res.ok) {
        const data = await res.json();
        set({ sampleFiles: data });
      }
    } catch (e) {}
  },

  previewSampleFile: async (filename: string) => {
    set({ isUploading: true });
    try {
      const res = await apiFetch(`${API_BASE}/api/sample-files/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, role: get().portalRole || 'seller' })
      });
      if (res.ok) {
        const reviewData: ExtractionReviewResult = await res.json();
        set({ extractionReview: reviewData, isUploading: false });
        get().addToast({
          type: 'success',
          title: 'Document Parsed (NLP Engine)',
          message: `Extracted parameters from ${filename}. Please review before ontology ingestion.`
        });
      } else {
        set({ isUploading: false });
      }
    } catch (e) {
      set({ isUploading: false });
      get().addToast({
        type: 'alert',
        title: 'Document Extraction Failed',
        message: `Could not parse sample file ${filename}.`
      });
    }
  },

  previewUploadFile: async (file: File) => {
    set({ isUploading: true });
    const formData = new FormData();
    formData.append('file', file);
    formData.append('role', get().portalRole || 'seller');

    try {
      const res = await apiFetch(`${API_BASE}/api/extract-preview`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        const reviewData: ExtractionReviewResult = await res.json();
        set({ extractionReview: reviewData, isUploading: false });
        get().addToast({
          type: 'success',
          title: 'NLP Extraction Complete',
          message: `Identified '${reviewData.material_name}' (${reviewData.quantity_tons} MT) from ${file.name}.`
        });
      } else {
        set({ isUploading: false });
        get().addToast({
          type: 'alert',
          title: 'Parsing Error',
          message: 'Unable to extract entities from uploaded document.'
        });
      }
    } catch (e) {
      set({ isUploading: false });
      get().addToast({
        type: 'alert',
        title: 'Upload Failed',
        message: 'Could not connect to the document ingestion pipeline.'
      });
    }
  },

  confirmIngestion: async (payload) => {
    set({ isLoading: true });
    try {
      const res = await apiFetch(`${API_BASE}/api/confirm-ingestion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result: OntologyIngestionResult = await res.json();
      const newStream = result.stream;

      if (newStream.role === 'seller') {
        set((state) => ({ 
          sellerStreams: [newStream, ...state.sellerStreams],
          activeStream: newStream,
          ingestedOntology: result,
          synergyCards: result.synergy_cards,
          extractionReview: null,
          isLoading: false
        }));
      } else {
        set((state) => ({ 
          buyerRequests: [newStream, ...state.buyerRequests],
          activeStream: newStream,
          ingestedOntology: result,
          synergyCards: [],
          extractionReview: null,
          isLoading: false
        }));
      }

      get().addToast({
        type: 'success',
        title: 'Ingested into Knowledge Graph',
        message: `Standardized to EWC ${newStream.ewc_code}. Calculated ${result.synergy_cards.length} TOPSIS MCDA synergy opportunities.`
      });

      get().fetchGraph();
      get().fetchMatches();
      get().fetchStreamsAndRequests();
      return result;
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },

  fetchSynergyCards: async (streamId: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/synergy-cards/${streamId}`);
      if (res.ok) {
        const cards: SynergyCard[] = await res.json();
        set({ synergyCards: cards });
      }
    } catch (e) {}
  },

  generateMTA: async (card: SynergyCard, stream: MaterialStream) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/mta/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stream_id: stream.id,
          card_id: card.id,
          partner_anonymized_id: card.partner_anonymized_id,
          partner_application: card.partner_application,
          distance_km: card.distance_km,
          freight_cost_inr: card.freight_cost_inr,
          co2_avoided_tons: card.co2_avoided_tons,
          net_savings_inr: card.net_savings_inr
        })
      });
      const mtaData: MaterialTransferAgreementModalData = await res.json();
      set({ activeMTA: mtaData });
      return mtaData;
    } catch (e) {
      throw e;
    }
  },

  signAndExecuteMTA: async (mta: MaterialTransferAgreementModalData, stream: MaterialStream) => {
    const payload = {
      match_id: mta.agreement_reference,
      seller_material: mta.generator_material,
      buyer_requirement: mta.off_taker_application,
      seller_name: mta.generator_name,
      buyer_name: mta.off_taker_anonymized_id,
      quantity_tons: mta.allocated_quantity_tons,
      deal_value_inr: mta.economic_value_inr,
      co2_saved_tons: mta.certified_co2_reduction_tco2e
    };

    const res = await apiFetch(`${API_BASE}/api/proposals/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const order: ProposalOrder = await res.json();

    set((state) => ({
      deals: [order, ...state.deals],
      activeMTA: null,
      synergyCards: state.synergyCards.map(c => c.partner_anonymized_id === mta.off_taker_anonymized_id ? { ...c, status: 'Agreement Signed' } : c)
    }));

    get().addToast({
      type: 'success',
      title: 'Material Transfer Agreement Executed!',
      message: `MTA #${order.agreement_ref} signed and waybill ${order.tracking_number} dispatched.`
    });

    return order;
  },

  sendProposal: async (match: MatchResult) => {
    const floor = match.base_price_inr_per_ton;
    return get().submitBid(match, floor + Math.max(1, floor * 0.05));
  },

  submitBid: async (match: MatchResult, bidPrice: number) => {
    const payload = {
      match_id: match.id,
      seller_stream_id: match.seller_stream_id,
      buyer_stream_id: match.buyer_stream_id,
      quantity_tons: match.quantity_tons,
      bid_price_inr_per_ton: bidPrice,
    };

    const res = await apiFetch(`${API_BASE}/api/proposals/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.detail || 'Could not submit bid');
    }
    const order: ProposalOrder = await res.json();

    set((state) => ({
      deals: [order, ...state.deals],
      matches: state.matches.map(m => m.id === match.id ? { ...m, status: 'Request Sent' } : m)
    }));

    get().addToast({
      type: 'success',
      title: 'Exchange Request Dispatched!',
      message: `Bid #${order.order_id} sent to ${match.seller_facility}.`
    });

    return order;
  },

  updateDealStatus: async (orderId: string, status: ProposalOrder['status']) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/proposals/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error('Could not save deal status');

      const updatedDeal: ProposalOrder = await res.json();
      set((state) => ({
        deals: state.deals.map(d => d.order_id === orderId ? updatedDeal : d)
      }));

      get().addToast({
        type: 'success',
        title: 'Deal Status Saved',
        message: `Order #${orderId} is now marked as '${updatedDeal.status}'.`
      });
    } catch (e) {
      get().addToast({
        type: 'alert',
        title: 'Could Not Save Deal Status',
        message: 'The local database could not be reached. The current deal state has been reloaded.'
      });
      await get().fetchDeals();
    }
  },

  resetAllStreams: async () => {
    try {
      await apiFetch(`${API_BASE}/api/reset-streams`, { method: 'POST' });
      set({
        sellerStreams: [],
        buyerRequests: [],
        synergyCards: [],
        activeStream: null,
        extractionReview: null,
        ingestedOntology: null,
        deals: [],
        matches: []
      });
      get().addToast({
        type: 'info',
        title: 'Demo Data Restored',
        message: 'The seller sample and seeded buyer requirements are ready to match again.'
      });
    } catch (e) {}
  },

  fetchStreamsAndRequests: async () => {
    try {
      const [sRes, bRes] = await Promise.all([
        apiFetch(`${API_BASE}/api/seller/streams`),
        apiFetch(`${API_BASE}/api/buyer/requests`)
      ]);
      if (sRes.ok && bRes.ok) {
        const sData = await sRes.json();
        const bData = await bRes.json();
        set({ sellerStreams: sData, buyerRequests: bData });
        if (!get().activeStream) {
          const matchingBuyer = bData.find((buyer: MaterialStream) =>
            sData.some((seller: MaterialStream) => seller.ewc_code === buyer.ewc_code)
          );
          const preferredStreams = get().portalRole === 'buyer'
            ? [matchingBuyer || bData[0]].filter(Boolean)
            : sData;
          if (preferredStreams.length > 0) get().setActiveStream(preferredStreams[0]);
        }
      }
    } catch (e) {}
  },

  fetchMatches: async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/matches`);
      if (res.ok) {
        const data = await res.json();
        set({ matches: data });
      }
    } catch (e) {}
  },

  fetchDeals: async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/proposals`);
      if (res.ok) {
        const data = await res.json();
        set({ deals: data });
      }
    } catch (e) {}
  },

  fetchPriceFloors: async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/regulatory-price-floors`);
      if (res.ok) set({ priceFloors: await res.json() });
    } catch (e) {}
  },

  fetchGraph: async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/graph`);
      if (res.ok) {
        const data = await res.json();
        set({ knowledgeGraph: data });
      }
    } catch (e) {}
  },

  translateTerm: async (term: string) => {
    if (!term.trim()) return;
    try {
      const res = await apiFetch(`${API_BASE}/api/translate?term=${encodeURIComponent(term)}`);
      if (res.ok) {
        const data = await res.json();
        set({ translation: data });
      }
    } catch (e) {}
  }
}));
