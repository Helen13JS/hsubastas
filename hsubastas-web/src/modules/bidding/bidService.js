import { getSupabaseClient } from '../../js/supabaseClient.js';
import { proposalPayload } from '../auctions/professionalService.js';
import { validateAmount } from '../auctions/marketplaceService.js';

export function createBidService(getClient = getSupabaseClient) {
  async function client() {
    const result = await getClient();
    if (!result) throw new Error('AUTH_REQUIRED');
    return result;
  }
  return {
    async watch(id, onChange, onStatus = () => {}) {
      const supabase = await client();
      const channel = supabase.channel(`auction-bids-${id}`)
        .on('postgres_changes',{event:'INSERT',schema:'public',table:'bids',filter:`auction_id=eq.${id}`},onChange)
        .subscribe(onStatus);
      return () => { void supabase.removeChannel(channel); };
    },
    async list(id) {
      const connection = await client();
      let result = await connection.rpc('list_detailed_auction_offers', {p_auction_id:id});
      if (result.error?.code === 'PGRST202') result = await connection.rpc('list_auction_offers', {p_auction_id:id});
      const {data,error} = result;
      if (error) throw error;
      return data;
    },
    async submit(id, amount, details) {
      const args = {p_auction_id:id,p_amount:validateAmount(amount)};
      const {data,error} = details ? await (await client()).rpc('submit_detailed_bid', {...args,...proposalPayload(details)}) : await (await client()).rpc('submit_bid',args);
      if (error) throw error;
      return data;
    },
    async award(auctionId, bidId) {
      const { data, error } = await (await client()).rpc('award_bid_with_contact', { p_auction_id: auctionId, p_bid_id: bidId });
      if (error) throw error;
      return data;
    },
  };
}
