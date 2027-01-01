import {FormEvent,useEffect,useState} from 'react';
import {collection,getDocs,onSnapshot,query,where} from 'firebase/firestore';
import {db} from './firebase';
import type {Auth} from './auth';
const label:Record<string,string>={unpaid:'Belum dibayar',waiting_verification:'Menunggu verifikasi',paid:'Dibayar',rejected:'Bukti ditolak',processing:'Diproses',completed:'Selesai',failed:'Gagal, hubungi admin'};
export default function Orders({a}:{a:Auth}){
  const [rates,setRates]=useState<any[]>([]),[pays,setPays]=useState<any[]>([]),[list,setList]=useState<any[]>([]);
  const [f,setF]=useState({method:'',payment:'',amount:'',username:''}),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[key,setKey]=useState(()=>crypto.randomUUID());
  const uid=a.user?.uid;
  useEffect(()=>{setList([]);if(!uid)return;
    for(const [c,set] of [['roblox_rates',setRates],['payment_methods',setPays]] as const) getDocs(query(collection(db!,c),where('active','==',true))).then(s=>set(s.docs.map(d=>({...d.data(),id:d.id})))).catch(()=>setMsg('Data gagal dimuat.'));
    return onSnapshot(query(collection(db!,'orders'),where('uid','==',uid)),s=>setList(s.docs.map(d=>({...d.data(),id:d.id} as any)).sort((x,y)=>y.createdAt-x.createdAt)),()=>setMsg('Order gagal dimuat.'));},[uid]);
  if(!a.user) return <button className="btn" onClick={a.login}>Masuk untuk order</button>;
  const post=async(url:string,body:object)=>{const r=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${await a.user!.getIdToken()}`},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error??'Gagal.');return d;};
  const run=(fn:()=>Promise<string>)=>{setBusy(true);setMsg('');fn().then(setMsg).catch(e=>setMsg(e.message)).finally(()=>setBusy(false));};
  const create=(e:FormEvent)=>{e.preventDefault();run(async()=>{const d=await post('/api/orders',{...f,amount:Number(f.amount),key});setKey(crypto.randomUUID());return `Order ${d.number} dibuat.`;});};
  const upload=(id:string,file:File)=>run(async()=>{
    if(file.size>3e6) throw new Error('Ukuran maksimal 3 MB.');
    const s=await post(`/api/orders/${id}/sign`,{});const fd=new FormData();
    Object.entries(s.fields).forEach(([k,v])=>fd.append(k,String(v)));fd.append('file',file);
    const r=await fetch(s.url,{method:'POST',body:fd});if(!r.ok)throw new Error('Upload gagal.');const u=await r.json();
    await post(`/api/orders/${id}/proof`,{publicId:u.public_id,version:u.version,signature:u.signature});return 'Bukti terkirim, menunggu verifikasi admin.';});
  const input=(k:'amount'|'username',p:string)=><input required className="field" placeholder={p} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>;
  const pick=(k:'method'|'payment',p:string,items:any[])=><select required className="field" value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}><option value="">{p}</option>{items.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>;
  return <div className="max-w-lg space-y-8 py-6">
    <form onSubmit={create} className="space-y-3"><h1 className="text-2xl">Buat order Robux</h1>
      {pick('method','Metode Robux',rates)}{input('amount','Jumlah Robux')}{input('username','Username Roblox')}{pick('payment','Metode pembayaran',pays)}
      <p>Cek username dan total harga di halaman Roblox sebelum membuat order.</p>
      <button className="btn" disabled={busy}>Buat order</button></form>
    <p role="status">{msg}</p>
    <ul className="space-y-5">{list.map(o=><li key={o.id} className="border-t pt-4" style={{borderColor:'var(--line)'}}><p className="font-semibold">{o.number}: Rp{o.total.toLocaleString('id-ID')}</p>
      <p>{o.amount} Robux untuk {o.robloxName}. {label[o.status]??o.status}{o.status==='rejected'&&`: ${o.reason}`}</p>
      {['unpaid','rejected'].includes(o.status)&&<><p className="whitespace-pre-line">{o.payment}: {o.instructions}</p><label>Upload bukti bayar <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>e.target.files?.[0]&&upload(o.id,e.target.files[0])}/></label></>}</li>)}</ul>
  </div>;
}
