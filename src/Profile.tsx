import {FormEvent,useEffect,useState} from 'react';
import {doc,getDoc,serverTimestamp,updateDoc} from 'firebase/firestore';
import {db} from './firebase';
import type {Auth} from './auth';
export default function Profile({a}:{a:Auth}){
  const [f,setF]=useState<{displayName:string;bio:string}|null>(null);
  const [msg,setMsg]=useState('');
  const uid=a.user?.uid;
  useEffect(()=>{setF(null);setMsg('');if(uid) getDoc(doc(db!,'users',uid)).then(s=>setF({displayName:s.data()?.displayName??a.user?.displayName??'',bio:s.data()?.bio??''})).catch(()=>setMsg('Profil gagal dimuat.'));},[uid]);
  if(a.loading) return <p>Memuat…</p>;
  if(!a.user) return <button className="btn" onClick={a.login}>Masuk dengan Google</button>;
  if(!f) return <p>{msg||'Memuat…'}</p>;
  const save=(e:FormEvent)=>{e.preventDefault();updateDoc(doc(db!,'users',uid!),{...f,updatedAt:serverTimestamp()}).then(()=>setMsg('Profil disimpan.')).catch(()=>setMsg('Gagal menyimpan. Coba lagi.'));};
  return <form onSubmit={save} className="max-w-md space-y-4"><h1 className="text-2xl">Profil saya</h1>
    <label className="block">Nama tampilan<input className="field" required maxLength={50} value={f.displayName} onChange={e=>setF({...f,displayName:e.target.value})}/></label>
    <label className="block">Bio<textarea className="field" maxLength={200} value={f.bio} onChange={e=>setF({...f,bio:e.target.value})}/></label>
    <button className="btn">Simpan profil</button><p role="status">{msg}</p></form>;
}
