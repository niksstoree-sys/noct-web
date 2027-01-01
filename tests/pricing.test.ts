import {test} from 'node:test';import assert from 'node:assert/strict';
import {quote} from '../worker/pricing.ts';
const r={rate:125,fee:0,min:100,max:10000};
test('total',()=>assert.equal(quote(r,1000).total,125000));
test('tolak input buruk',()=>{for(const a of [-1,0,99,10001,100.5,NaN]) assert.throws(()=>quote(r,a));});
test('tolak rate rusak',()=>assert.throws(()=>quote({...r,rate:NaN},1000)));
