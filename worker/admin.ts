import {dec,enc,Fail,OEnv,sha1,store,who} from './orders';
import {quote} from './pricing';
const next:Record<string,string[]>={waiting_verification:['paid','rejected'],paid:['processing'],processing:['completed','failed']};
export async function admin(req:Request,env:OEnv):Promise<unknown>{
  const uid=await who(req,env);if(!uid) throw new Fail('Silakan masuk lagi.',401);
  const text=await req.text();if(text.length>4000) throw new Fail('Request terlalu besar.',413);
  let b:any;try{b=JSON.parse(text)??{}}catch{throw new Fail('Data tidak valid.')}
  const db=await store(env),me=await db.get(`users/${uid}`);
  if(me?.status!=='active'||!['admin','super_admin'].includes(me.role)) throw new Fail('Akses ditolak.',403);
  const docs=async(r:Response)=>{if(!r.ok)throw new Error('read');return r.json() as Promise<any>};
  const id=()=>{if(!/^[\w-]{1,200}$/.test(b.id)) throw new Fail('ID tidak valid.');return b.id as string};
  const log=(action:string,target:string,detail:string)=>({update:{name:`${db.root}/admin_logs/${crypto.randomUUID()}`,fields:enc({uid,action,target,detail,at:Date.now()})}});
  const commit=async(writes:object[])=>{if(!(await db.call(':commit',{method:'POST',body:JSON.stringify({writes})})).ok) throw new Fail('Data berubah, muat ulang.',409);return {ok:true}};
  if(b.action==='list'){
    const status=typeof b.status==='string'&&b.status in next?b.status:'waiting_verification';
    const rows=await docs(await db.call(':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:'orders'}],where:{fieldFilter:{field:{fieldPath:'status'},op:'EQUAL',value:{stringValue:status}}},limit:50}})}));
    const orders=await Promise.all((rows as any[]).filter(r=>r.document).map(async r=>{const o:any=dec(r.document.fields);
      const proofUrl=o.proof?`https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/authenticated/s--${btoa(String.fromCharCode(...(await sha1(o.proof+env.CLOUDINARY_API_SECRET)).match(/../g)!.map(h=>parseInt(h,16)))).slice(0,8).replace(/\+/g,'-').replace(/\//g,'_')}--/${o.proof}`:null;
      return {...o,id:r.document.name.split('/').pop(),proofUrl,next:next[status]};}));
    const config=async(c:string)=>((await docs(await db.call(`/${c}?pageSize=100`))).documents??[]).map((d:any)=>({...dec(d.fields),id:d.name.split('/').pop()}));
    return {orders,roblox_rates:await config('roblox_rates'),payment_methods:await config('payment_methods')};
  }
  if(b.action==='status'){
    const o=await db.get(`orders/${id()}`);
    if(!o||!next[o.status]?.includes(b.status)) throw new Fail('Perubahan status tidak diizinkan.',409);
    const reason=String(b.reason??'').slice(0,200);
    if(b.status==='rejected'&&!reason) throw new Fail('Isi alasan penolakan.');
    return commit([{update:{name:`${db.root}/orders/${b.id}`,fields:enc({status:b.status,reason})},updateMask:{fieldPaths:['status','reason']},currentDocument:{updateTime:o._t}},log('status',b.id,`${o.status}>${b.status}`)]);
  }
  if(b.action==='save'){
    const c=b.collection,d=b.data??{},str=(k:string)=>String(d[k]??'').trim().slice(0,500);
    if(c!=='roblox_rates'&&c!=='payment_methods') throw new Fail('Data tidak valid.');
    if(!str('name')) throw new Fail('Nama wajib diisi.');
    let v:Record<string,string|number|boolean>={name:str('name'),active:d.active===true};
    if(c==='payment_methods') v.instructions=str('instructions');
    else{const r={rate:Number(d.rate),fee:Number(d.fee),min:Number(d.min),max:Number(d.max)};try{quote(r,r.min)}catch{throw new Fail('Angka rate, fee, min, atau max tidak valid.')}v={...v,...r,description:str('description'),eta:str('eta')};}
    return commit([{update:{name:`${db.root}/${c}/${id()}`,fields:enc(v)}},log('save',`${c}/${b.id}`,JSON.stringify(v).slice(0,500))]);
  }
  throw new Fail('Aksi tidak dikenal.');
}
