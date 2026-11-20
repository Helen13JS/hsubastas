import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAuctionImage,createImageUploadService} from './imageUploadService.js';
test('imagen local admite JPG/PNG/WebP hasta 5 MB y rechaza SVG, PDF, archivos vacíos o grandes',()=>{
  assert.equal(validateAuctionImage({type:'image/jpeg',size:1024}),'jpg');
  assert.equal(validateAuctionImage({type:'image/png',size:5*1024*1024}),'png');
  assert.equal(validateAuctionImage({type:'image/webp',size:100}),'webp');
  for(const file of [null,{type:'image/svg+xml',size:100},{type:'application/pdf',size:100},{type:'image/png',size:0},{type:'image/png',size:5242881}])assert.throws(()=>validateAuctionImage(file),/INVALID_AUCTION_IMAGE/);
});
test('subida usa identidad autenticada, nombre aleatorio y no sobrescribe imágenes existentes',async()=>{
  let uploaded;const file={type:'image/png',size:100,name:'../../ajeno.png'};
  const service=createImageUploadService(async()=>({auth:{getUser:async()=>({data:{user:{id:'user-id'}}})},storage:{from(bucket){assert.equal(bucket,'auction-images');return {upload:async(path,body,options)=>{uploaded={path,body,options};return {};},getPublicUrl:path=>({data:{publicUrl:`https://project.supabase.co/storage/v1/object/public/auction-images/${path}`}})};}}}));
  const url=await service.upload(file);assert.match(uploaded.path,/^user-id\/[0-9a-f-]+\.png$/);assert.equal(uploaded.body,file);assert.equal(uploaded.options.upsert,false);assert.equal(uploaded.options.contentType,'image/png');assert.ok(url.endsWith(uploaded.path));
});
test('sin sesión o ante fallo de Storage no devuelve un enlace de éxito ficticio',async()=>{
  const file={type:'image/png',size:100};
  await assert.rejects(createImageUploadService(async()=>({auth:{getUser:async()=>({data:{user:null}})}})).upload(file),/AUTH_REQUIRED/);
  const service=createImageUploadService(async()=>({auth:{getUser:async()=>({data:{user:{id:'user'}}})},storage:{from:()=>({upload:async()=>({error:{message:'denied'}})})}}));
  await assert.rejects(service.upload(file),/IMAGE_UPLOAD_FAILED/);
});
