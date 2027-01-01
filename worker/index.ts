import {quote} from './pricing';
import {orders,Fail,OEnv} from './orders';
import {admin} from './admin';
type Env=OEnv&{RL:{limit(o:{key:string}):Promise<{success:boolean}>}};
const json=(d:unknown,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const get=(url:string,init:RequestInit={})=>fetch(url,{...init,signal:AbortSignal.timeout(6000)});
export default {async fetch(req:Request,env:Env):Promise<Response>{
  const u=new URL(req.url);
  if(!(await env.RL.limit({key:req.headers.get('CF-Connecting-IP')??'local'})).success) return json({error:'Terlalu banyak request. Tunggu semenit.'},429);
  if(u.pathname.startsWith('/api/orders')||u.pathname==='/api/admin'){
    if(req.method!=='POST') return json({error:'Method tidak didukung.'},405);
    try{return json(await (u.pathname==='/api/admin'?admin:orders)(req,env));}catch(e){if(e instanceof Fail) return json({error:e.message},e.status);console.error(e);return json({error:'Layanan sedang bermasalah.'},502);}
  }
  if(req.method!=='GET') return json({error:'Method tidak didukung.'},405);
  try{
    if(u.pathname==='/api/quote'){
      const id=u.searchParams.get('method')??'';
      if(!/^[\w-]{1,60}$/.test(id)) return json({error:'Metode tidak valid.'},400);
      const res=await get(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/roblox_rates/${id}`);
      if(!res.ok) return json({error:'Metode tidak tersedia.'},404);
      const f=((await res.json()) as {fields:Record<string,{integerValue?:string}>}).fields;
      const n=(k:string)=>Number(f[k]?.integerValue??NaN);
      try{return json(quote({rate:n('rate'),fee:n('fee'),min:n('min'),max:n('max')},Number(u.searchParams.get('amount'))));}
      catch(e){return json({error:(e as Error).message},400);}
    }
    if(u.pathname==='/api/roblox/user'){
      const name=u.searchParams.get('username')??'';
      if(!/^(?!_)(?!.*_$)[A-Za-z0-9_]{3,20}$/.test(name)) return json({error:'Format username tidak valid.'},400);
      const res=await get('https://users.roblox.com/v1/usernames/users',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({usernames:[name],excludeBannedUsers:false})});
      if(!res.ok) return json({error:'Roblox sedang tidak bisa dihubungi.'},502);
      const user=((await res.json()) as {data:{id:number;name:string;displayName:string}[]}).data[0];
      if(!user) return json({error:'Username tidak ditemukan.'},404);
      let avatar:string|null=null;
      try{const t=await get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${user.id}&size=150x150&format=Png`);avatar=((await t.json()) as {data:{imageUrl:string}[]}).data[0]?.imageUrl??null;}catch{}
      return json({id:user.id,name:user.name,displayName:user.displayName,avatar});
    }
    return json({error:'Tidak ditemukan.'},404);
  }catch{return json({error:'Layanan sedang bermasalah. Coba lagi.'},502);}
}};
