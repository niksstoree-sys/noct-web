import {FormEvent,useEffect,useState} from 'react';
import type {Auth} from './auth';
const fields={roblox_rates:['id','name','description','eta','rate','fee','min','max'],payment_methods:['id','name','instructions']};
type C=keyof typeof fields;
export default function Admin({a}:{a:Auth}){
  const [data,setData]=useState<any>(null),[status,setStatus]=useState('waiting_verification'),[msg,setMsg]=useState('');
  const [c,setC]=useState<C>('roblox_rates'),[f,setF]=useState<any>({}),[busy,setBusy]=useState(false);
  const post=async(body:object)=>{const r=await fetch('/api/admin',{method:'POST',headers:{Authorization:`Bearer ${await a.user!.getIdToken()}`},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error??'Gagal.');return d;};
  const load=()=>post({action:'list',status}).then(setData).catch(e=>setMsg(e.message));
  useEffect(()=>{setData(null);setMsg('');if(a.user) load();},[a.user?.uid,status]);
  const run=(body:object)=>{setBusy(true);setMsg('');post(body).then(()=>{setMsg('Tersimpan.');return load()}).catch(e=>setMsg(e.message)).finally(()=>setBusy(false));};
  if(!a.user) return <button className="btn" onClick={a.login}>Masuk</button>;
  if(!data) return <p>{msg||'Memuat…'}</p>;
  const move=(id:string,s:string)=>{const reason=s==='rejected'?window.prompt('Alasan penolakan'):'';if(reason!==null) run({action:'status',id,status:s,reason});};
  const save=(e:FormEvent)=>{e.preventDefault();run({action:'save',collection:c,id:f.id,data:f});};
  return <div className="space-y-8 py-6"><h1 className="text-2xl">Admin</h1><p role="status">{msg}</p>
    <select aria-label="Status order" className="field" value={status} onChange={e=>setStatus(e.target.value)}><option value="waiting_verification">Menunggu verifikasi</option><option value="paid">Dibayar</option><option value="processing">Diproses</option></select>
    <ul className="space-y-4">{!data.orders.length&&<li>Tidak ada order.</li>}{data.orders.map((o:any)=><li key={o.id} className="space-y-1"><p className="font-semibold">{o.number}, Rp{o.total.toLocaleString('id-ID')} via {o.payment}</p><p>{o.amount} Robux ({o.method}) untuk {o.robloxName}</p>
      {o.proofUrl&&<a className="underline" href={o.proofUrl} target="_blank" rel="noreferrer">Lihat bukti</a>}<div className="flex gap-2">{o.next.map((s:string)=><button key={s} className="btn" disabled={busy} onClick={()=>move(o.id,s)}>{({paid:'Setujui',rejected:'Tolak',processing:'Proses',completed:'Selesai',failed:'Gagal'} as any)[s]}</button>)}</div></li>)}</ul>
    <form onSubmit={save} className="max-w-lg space-y-3"><h2 className="text-xl">Rate dan pembayaran</h2>
      <select aria-label="Jenis data" className="field" value={c} onChange={e=>{setC(e.target.value as C);setF({})}}><option value="roblox_rates">Rate Robux</option><option value="payment_methods">Metode pembayaran</option></select>
      <select aria-label="Pilih data" className="field" value={data[c].some((x:any)=>x.id===f.id)?f.id:''} onChange={e=>setF(data[c].find((x:any)=>x.id===e.target.value)??{})}><option value="">Buat baru</option>{data[c].map((x:any)=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
      {fields[c].map(k=><label key={k} className="block">{k}<textarea rows={k==='instructions'?4:1} required={k!=='description'&&k!=='eta'} className="field" value={f[k]??''} onChange={e=>setF({...f,[k]:e.target.value})}/></label>)}
      <label className="block"><input type="checkbox" checked={!!f.active} onChange={e=>setF({...f,active:e.target.checked})}/> Aktif</label>
      <button className="btn" disabled={busy}>Simpan</button></form></div>;
}
