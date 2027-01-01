import {StrictMode,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Link,Route,Routes} from 'react-router-dom';
import {Moon,Sun} from 'lucide-react';
import {useAuth} from './auth';
import Home from './Home';
import Profile from './Profile';
import Orders from './Orders';
import Admin from './Admin';
import Roblox from './Roblox';
import './index.css';
function App(){
  const a=useAuth();
  const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('theme')??'dark'}catch{return 'dark'}});
  useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('theme',theme)}catch{}},[theme]);
  return <div className="mx-auto max-w-6xl px-4">
    <nav className="flex items-center gap-4 py-4"><Link to="/" className="mr-auto flex items-center gap-2 font-semibold"><img src="/logo.png" alt="" className="h-8 w-8"/>Noctra Store</Link>
      <button aria-label="Ganti tema" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={20}/>:<Moon size={20}/>}</button>
      <Link to="/roblox">Roblox</Link><Link to="/orders">Order</Link>
      {a.user?<><Link to="/profile">Profil</Link><button onClick={a.logout}>Keluar</button></>:<button className="btn" onClick={a.login} disabled={a.loading}>Masuk</button>}</nav>
    {a.error&&<p role="alert" className="mb-3">{a.error}</p>}
    <main><Routes><Route path="/" element={<Home/>}/><Route path="/roblox" element={<Roblox/>}/><Route path="/admin" element={<Admin a={a}/>}/><Route path="/orders" element={<Orders a={a}/>}/><Route path="/profile" element={<Profile a={a}/>}/><Route path="*" element={<p>Halaman tidak ditemukan.</p>}/></Routes></main>
  </div>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App/></BrowserRouter></StrictMode>);
