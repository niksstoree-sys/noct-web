import {useEffect,useState} from 'react';
import {collection,getDocs,query,where} from 'firebase/firestore';
import {db} from './firebase';
type Cat={id:string;name:string;description?:string};
export default function Home(){
  const [cats,setCats]=useState<Cat[]|null>(null);
  const [err,setErr]=useState(false);
  useEffect(()=>{if(!db){setCats([]);return;}
    getDocs(query(collection(db,'categories'),where('active','==',true))).then(s=>setCats(s.docs.map(d=>({...(d.data() as Omit<Cat,'id'>),id:d.id})))).catch(()=>setErr(true));},[]);
  return <>
    <section className="rounded-3xl px-6 py-20 sm:px-12 sm:py-28" style={{background:'radial-gradient(ellipse at 80% 0%,#6D28D955,transparent 60%),var(--panel)'}}>
      <h1 className="max-w-3xl text-3xl leading-tight sm:text-5xl">Your gaming needs, one destination.</h1>
      <p className="mt-5 max-w-xl" style={{color:'var(--muted)'}}>Top up, collect, and upgrade your gaming experience with Noctra Store.</p>
      <a className="btn mt-8 inline-block" href="#games">Explore Products</a>
    </section>
    <section id="games" className="py-14"><h2 className="mb-6 text-2xl">Pilih game</h2>
      {err?<p>Daftar game gagal dimuat. Muat ulang halaman.</p>:!cats?<div className="h-24 animate-pulse rounded-xl" style={{background:'var(--panel)'}}/>:!cats.length?<p>Belum ada game yang tersedia.</p>:
      <ul className="grid gap-px sm:grid-cols-3" style={{background:'var(--line)'}}>{cats.map(c=><li key={c.id} className="p-6" style={{background:'var(--bg)'}}><h3 className="font-semibold">{c.name}</h3><p style={{color:'var(--muted)'}}>{c.description}</p></li>)}</ul>}
    </section></>;
}
