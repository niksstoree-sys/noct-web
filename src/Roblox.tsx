import {FormEvent,useEffect,useState} from 'react';
import {collection,getDocs,query,where} from 'firebase/firestore';
import {db} from './firebase';
type M={id:string;name:string;description?:string;eta?:string};
type Q={subtotal:number;fee:number;total:number;rate:number};
type U={id:number;name:string;displayName:string;avatar:string|null};
const rp=(n:number)=>'Rp'+n.toLocaleString('id-ID');
async function api<T>(url:string):Promise<T>{
  const r=await fetch(url);const d=await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(d.error??'Server tidak bisa dihubungi.');
  return d;
}
export default function Roblox(){
  const [ms,setMs]=useState<M[]>([]);const [id,setId]=useState('');const [amount,setAmount]=useState('');
  const [q,setQ]=useState<Q|null>(null);const [qe,setQe]=useState('');
  const [name,setName]=useState('');const [user,setUser]=useState<U|null>(null);const [ue,setUe]=useState('');const [ok,setOk]=useState(false);
  useEffect(()=>{if(db) getDocs(query(collection(db,'roblox_rates'),where('active','==',true))).then(s=>setMs(s.docs.map(d=>({...(d.data() as Omit<M,'id'>),id:d.id})))).catch(()=>setQe('Metode gagal dimuat.'));},[]);
  useEffect(()=>{setQ(null);setQe('');if(!id||!amount) return;let live=true;
    const t=setTimeout(()=>api<Q>(`/api/quote?method=${encodeURIComponent(id)}&amount=${encodeURIComponent(amount)}`).then(d=>live&&setQ(d)).catch(e=>live&&setQe(e.message)),400);
    return ()=>{live=false;clearTimeout(t)};},[id,amount]);
  const check=(e:FormEvent)=>{e.preventDefault();setUser(null);setUe('');setOk(false);api<U>(`/api/roblox/user?username=${encodeURIComponent(name)}`).then(setUser).catch(x=>setUe(x.message));};
  const m=ms.find(x=>x.id===id);
  return <div className="grid gap-12 py-6 md:grid-cols-2">
    <section className="space-y-4"><h1 className="text-2xl">Hitung harga Robux</h1>
      <label className="block">Metode<select className="field" value={id} onChange={e=>setId(e.target.value)}><option value="">{ms.length?'Pilih metode':'Belum ada metode aktif'}</option>{ms.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      {m&&<p>{m.description} {m.eta&&`Estimasi: ${m.eta}.`}</p>}
      <label className="block">Jumlah Robux<input className="field" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value.replace(/\D/g,''))}/></label>
      {q&&<dl className="grid grid-cols-2 gap-1"><dt>Rate</dt><dd>{rp(q.rate)}</dd><dt>Subtotal</dt><dd>{rp(q.subtotal)}</dd><dt>Biaya tambahan</dt><dd>{rp(q.fee)}</dd><dt className="font-semibold">Total</dt><dd className="font-semibold">{rp(q.total)}</dd></dl>}
      <p role="status">{qe}</p></section>
    <section className="space-y-4"><h2 className="text-2xl">Cek akun Roblox</h2>
      <form onSubmit={check} className="flex gap-2"><input aria-label="Username Roblox" className="field" placeholder="Username Roblox" value={name} onChange={e=>setName(e.target.value)}/><button className="btn">Cari</button></form>
      <p role="status">{ue}</p>
      {user&&<div className="space-y-2">{user.avatar&&<img src={user.avatar} alt="" width={96} height={96}/>}<p>{user.displayName} (@{user.name}), ID {user.id}</p>
        <a className="underline" href={`https://www.roblox.com/users/${user.id}/profile`} target="_blank" rel="noreferrer">Buka profil</a>
        {ok?<p>Akun dikonfirmasi. Ini bukan bukti kepemilikan.</p>:<div className="flex gap-2"><button className="btn" onClick={()=>setOk(true)}>Ya, ini akun saya</button><button onClick={()=>{setUser(null);setName('')}}>Bukan, cari lagi</button></div>}</div>}
    </section></div>;
}
