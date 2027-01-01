import {useEffect,useState} from 'react';
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut,User} from 'firebase/auth';
import {doc,getDoc,serverTimestamp,setDoc,updateDoc} from 'firebase/firestore';
import {auth,db} from './firebase';
async function syncProfile(u:User){
  const ref=doc(db!,'users',u.uid);
  if((await getDoc(ref)).exists()) return updateDoc(ref,{lastLoginAt:serverTimestamp()});
  await setDoc(ref,{uid:u.uid,email:u.email,displayName:(u.displayName??'Customer').slice(0,50),photoURL:u.photoURL??'',bio:'',role:'customer',status:'active',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),lastLoginAt:serverTimestamp()});
}
export function useAuth(){
  const [user,setUser]=useState<User|null>(null);
  const [loading,setLoading]=useState(!!auth);
  const [error,setError]=useState('');
  useEffect(()=>auth?onAuthStateChanged(auth,u=>{setUser(u);setLoading(false);
    if(u) syncProfile(u).catch(()=>setError('Profil gagal disinkronkan. Coba muat ulang.'));}):undefined,[]);
  const login=()=>auth?signInWithPopup(auth,new GoogleAuthProvider()).catch(()=>setError('Login dibatalkan atau gagal. Coba lagi.')):setError('Firebase belum dikonfigurasi.');
  return {user,loading,error,login,logout:()=>auth&&signOut(auth)};
}
export type Auth=ReturnType<typeof useAuth>;
