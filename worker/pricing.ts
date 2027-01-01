export type Rate={rate:number;fee:number;min:number;max:number};
export function quote(r:Rate,amount:number){
  const ok=(n:number)=>Number.isSafeInteger(n)&&n>=0;
  if(![r.rate,r.fee,r.min,r.max].every(ok)||r.rate<1||r.min<1||r.max<r.min) throw new Error('Rate belum diatur dengan benar.');
  if(!ok(amount)||amount<r.min||amount>r.max) throw new Error(`Jumlah harus ${r.min}–${r.max} Robux.`);
  const subtotal=amount*r.rate;
  return {amount,rate:r.rate,subtotal,fee:r.fee,total:subtotal+r.fee};
}
