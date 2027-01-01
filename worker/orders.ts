import {createRemoteJWKSet,importPKCS8,jwtVerify,SignJWT} from 'jose';
import {quote} from './pricing';
export type OEnv={FIREBASE_PROJECT_ID:string;FIREBASE_CLIENT_EMAIL:string;FIREBASE_PRIVATE_KEY:string;CLOUDINARY_CLOUD_NAME:string;CLOUDINARY_API_KEY:string;CLOUDINARY_API_SECRET:string};
const jwks=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
class Fail extends Error{constructor(m:string,public status=400){super(m)}}
export const enc=(o:Record<string,string|number|boolean>)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?{integerValue:String(v)}:typeof v==='boolean'?{booleanValue:v}:{stringValue:v}]));
export const dec=(f:any)=>Object.fromEntries(Object.entries<any>(f??{}).map(([k,v])=>[k,'integerValue' in v?Number(v.integerValue):v.booleanValue??v.stringValue]));
export async function sha1(s:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('')}
export async function store(env:OEnv){
  const key=await importPKCS8(env.FIREBASE_PRIVATE_KEY.replace(/\\n/g,'\n'),'RS256');
  const jwt=await new SignJWT({scope:'https://www.googleapis.com/auth/datastore'}).setProtectedHeader({alg:'RS256'}).setIssuer(env.FIREBASE_CLIENT_EMAIL).setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('5m').sign(key);
  const t=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:jwt})});
  if(!t.ok) throw new Error('token');
  const {access_token}=await t.json() as {access_token:string};
  const root=`projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const call=(path:string,init:RequestInit={})=>fetch(`https://firestore.googleapis.com/v1/${root}${path}`,{...init,headers:{Authorization:`Bearer ${access_token}`,'Content-Type':'application/json'}});
  const get=async(p:string)=>{const r=await call('/'+p);if(r.status===404)return null;if(!r.ok)throw new Error('get');const d=await r.json() as any;return {...dec(d.fields),_t:d.updateTime as string} as any};
  return {call,get,root};
}
export async function who(req:Request,env:OEnv){
  try{const t=req.headers.get('Authorization')?.replace('Bearer ','')??'';return (await jwtVerify(t,jwks,{issuer:`https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,audience:env.FIREBASE_PROJECT_ID,algorithms:['RS256']})).payload.sub??'';}catch{return ''}
}
export async function orders(req:Request,env:OEnv):Promise<unknown>{
  const uid=await who(req,env);
  if(!uid) throw new Fail('Silakan masuk lagi.',401);
  const text=await req.text();if(text.length>2000) throw new Fail('Request terlalu besar.',413);
  let b:any;try{b=JSON.parse(text)??{}}catch{throw new Fail('Data tidak valid.')}
  const db=await store(env);
  if((await db.get(`users/${uid}`))?.status!=='active') throw new Fail('Akun tidak aktif.',403);
  const path=new URL(req.url).pathname;
  const safe=(s:unknown)=>{if(typeof s!=='string'||!/^[\w-]{1,100}$/.test(s))throw new Fail('Data tidak valid.');return s};
  if(path==='/api/orders'){
    const id=`${uid}_${safe(b.key)}`;
    const old=await db.get(`orders/${id}`);if(old) return {id,number:old.number};
    const rate=await db.get(`roblox_rates/${safe(b.method)}`),pay=await db.get(`payment_methods/${safe(b.payment)}`);
    if(!rate?.active||!pay?.active) throw new Fail('Metode tidak tersedia.');
    let q;try{q=quote(rate,Number(b.amount))}catch(e){throw new Fail((e as Error).message)}
    if(!/^[A-Za-z0-9_]{3,20}$/.test(b.username)) throw new Fail('Username tidak valid.');
    const r=await fetch('https://users.roblox.com/v1/usernames/users',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({usernames:[b.username]})});
    const user=r.ok?((await r.json()) as any).data[0]:null;
    if(!user) throw new Fail('Akun Roblox tidak bisa diverifikasi.');
    const c=await db.call(':commit',{method:'POST',body:JSON.stringify({writes:[{transform:{document:`${db.root}/counters/orders`,fieldTransforms:[{fieldPath:'n',increment:{integerValue:'1'}}]}}]})});
    if(!c.ok) throw new Error('counter');
    const n=((await c.json()) as any).writeResults[0].transformResults[0].integerValue as string;
    const year=new Date(Date.now()+7*36e5).getUTCFullYear(),number=`NCT-${year}-${n.padStart(6,'0')}`;
    const w=await db.call(`/orders?documentId=${id}`,{method:'POST',body:JSON.stringify({fields:enc({uid,number,method:rate.name,amount:q.amount,rate:q.rate,fee:q.fee,total:q.total,robloxId:user.id,robloxName:user.name,payment:pay.name,instructions:pay.instructions,status:'unpaid',createdAt:Date.now()})})});
    if(!w.ok&&w.status!==409) throw new Error('create');
    return {id,number};
  }
  const m=path.match(/^\/api\/orders\/([\w-]{1,200})\/(sign|proof)$/);
  const order=m&&await db.get(`orders/${m[1]}`);
  if(!m||!order||order.uid!==uid) throw new Fail('Order tidak ditemukan.',404);
  if(!['unpaid','rejected'].includes(order.status)) throw new Fail('Bukti tidak bisa diubah pada status ini.',409);
  const prefix=`noctra/payment-proofs/${m[1]}_`;
  if(m[2]==='sign'){
    const p={allowed_formats:'jpg,png,webp',public_id:prefix+Date.now(),timestamp:Math.floor(Date.now()/1000),type:'authenticated'};
    const signature=await sha1(Object.entries(p).map(([k,v])=>`${k}=${v}`).join('&')+env.CLOUDINARY_API_SECRET);
    return {url:`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,fields:{...p,signature,api_key:env.CLOUDINARY_API_KEY}};
  }
  if(typeof b.publicId!=='string'||!b.publicId.startsWith(prefix)||b.signature!==await sha1(`public_id=${b.publicId}&version=${b.version}${env.CLOUDINARY_API_SECRET}`)) throw new Fail('Bukti tidak valid.');
  const mask=['status','proof'].map(f=>'updateMask.fieldPaths='+f).join('&');
  const w=await db.call(`/orders/${m[1]}?${mask}&currentDocument.updateTime=${encodeURIComponent(order._t)}`,{method:'PATCH',body:JSON.stringify({fields:enc({status:'waiting_verification',proof:b.publicId})})});
  if(!w.ok) throw new Fail('Order berubah, coba lagi.',409);
  return {ok:true};
}
export {Fail};
