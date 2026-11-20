import {getSupabaseClient} from '../../js/supabaseClient.js';
const bucket='auction-images';
const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
export function validateAuctionImage(file){
  if(!file||!types[file.type]||file.size<=0||file.size>5*1024*1024)throw new Error('INVALID_AUCTION_IMAGE');
  return types[file.type];
}
export function createImageUploadService(getClient=getSupabaseClient){
  return {async upload(file){
    const extension=validateAuctionImage(file);
    const client=await getClient();if(!client)throw new Error('AUTH_REQUIRED');
    const {data,error:authError}=await client.auth.getUser();
    if(authError)throw authError;if(!data?.user)throw new Error('AUTH_REQUIRED');
    const path=`${data.user.id}/${globalThis.crypto.randomUUID()}.${extension}`;
    const storage=client.storage.from(bucket);
    const {error}=await storage.upload(path,file,{contentType:file.type,upsert:false,cacheControl:'31536000'});
    if(error)throw Object.assign(new Error('IMAGE_UPLOAD_FAILED'),{cause:error});
    const {data:asset}=storage.getPublicUrl(path);
    if(!asset?.publicUrl)throw new Error('IMAGE_UPLOAD_FAILED');
    return asset.publicUrl;
  }};
}
