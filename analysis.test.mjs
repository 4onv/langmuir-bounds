import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r','').trim();
const html=read('index.html');
const engine=html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const {decimal,parse,region,conflict,csv}=Function(engine+'\nreturn {decimal,parse,region,conflict,csv}')();
const demo=read('synthetic.csv'),sample=parse(demo);
const rows=text=>parse('bar,mol_kg,tolerance\n'+text);
const approx=(x,y)=>assert.ok(Math.abs(x-y)<=1e-11*Math.max(1,Math.abs(y)),x+' differs from '+y);

test('SI pressure headers preserve bounds and normalized CSV values',()=>{
  const base=rows('0.5,3,0\n1.5,4.5,0');
  for(const [symbol,x,y] of [['Pa',50000,150000],['kPa',50,150],['MPa',0.05,0.15]]){
    const input=parse([symbol+',mol_kg,tolerance',x+',3,0',y+',4.5,0'].join('\n').replaceAll(',','\t'));
    assert.deepEqual(input,base);
    const r=region(input);
    assert.deepEqual(r.at(decimal(2.5)),[5,5]);
    assert.equal(csv(input,r,decimal(2.5),'custom'),csv(base,region(base),decimal(2.5),'custom'));
  }
});
test('unit conversion respects the exact pressure grid and range',()=>{
  const table=(symbol,p)=>parse(symbol+',mol_kg,tolerance\n'+p+',1,0\n1,2,0');
  assert.equal(table('Pa','99999999999.9')[0].p,999999999999n);
  assert.equal(table('MPa','0.0000001')[0].p,1n);
  assert.equal(table('kPa','0.0001')[0].p,1n);
  for(const [symbol,p] of [['Pa','1.01'],['kPa','0.00001'],['MPa','100000'],['bar','0.0000001'],['barg','1'],['psi','1']])
    assert.throws(()=>table(symbol,p));
});
test('the embedded synthetic example recovers the generating curve',()=>{
  assert.equal(html.match(/id="example">([\s\S]*?)<\/script>/)[1],demo);
  const r=region(sample);
  assert.ok(r.capacity[0]<4&&r.capacity[1]>4);
  assert.ok(r.affinity[0]<1&&r.affinity[1]>1);
  approx(r.at(decimal(5))[0],3.29311897106109);
  approx(r.at(decimal(5))[1],3.37354231974922);
  assert.deepEqual(r.at(0n),[0,0]);
});
test('low pressures permit a limiting straight line and unbounded capacity',()=>{
  const subset=sample.slice(0,4),r=region(subset);
  assert.equal(r.capacity[1],Infinity);
  assert.equal(r.affinity[0],0);
  approx(r.at(decimal(5))[1],5*Math.min(...subset.map(x=>Number(x.q+x.t)/Number(x.p))));
});
test('exactly determined parameters with unequal pressure scales',()=>{
  const r=region(rows('0.5,3,0\n1.5,4.5,0'));
  assert.deepEqual(r.capacity,[6,6]);assert.deepEqual(r.affinity,[2,2]);
  assert.deepEqual(r.at(decimal('2.5')),[5,5]);
});
test('two separated loading intervals match direct inversion at all four corners',()=>{
  const r=region(rows('1,2,0.1\n3,3,0.1'));
  const corners=[];
  for(const a of [1.9,2.1])for(const b of [2.9,3.1]){
    const K=(3*a-b)/(3*(b-a)),Q=a*(1+K)/K;
    corners.push({K,Q});
  }
  for(const p of [0.1,1,1.9,3,10]){
    const q=corners.map(({K,Q})=>Q*K*p/(1+K*p));
    const [lo,hi]=r.at(decimal(p));
    approx(lo,Math.min(...q));approx(hi,Math.max(...q));
  }
});
test('axis-only constant and linear fits are excluded',()=>{
  for(const x of ['1,2,0\n2,2,0','1,2,0\n2,4,0','1,0,0\n2,1,0'])
    assert.equal(region(rows(x)),null);
});
test('readings with only upper limits leave both parameter ranges open',()=>{
  const r=region(rows('1,0,2\n2,0,3'));
  assert.deepEqual(r.capacity,[0,Infinity]);assert.deepEqual(r.affinity,[0,Infinity]);
  assert.deepEqual(r.at(decimal(1)),[0,2]);
});
test('a three-row conflict can have individually compatible pairs',()=>{
  const list=rows('1,2,0\n2,3,0\n3,3.2,0\n1,2,1');
  assert.equal(region(list),null);
  assert.deepEqual(conflict(list),[2,3,4]);
  for(const p of list.slice(0,3))assert.ok(region(list.filter(x=>x!==p)));
});
test('a zero upper bound is a single-row conflict',()=>{
  assert.deepEqual(conflict(rows('1,1,0\n2,0,0\n3,2,0')),[3]);
});
test('replicates must intersect even at the sixth decimal place',()=>{
  assert.ok(region(rows('1,2,0.000001\n1,2.000002,0.000001')));
  assert.equal(region(rows('1,2,0.000001\n1,2.000003,0.000001')),null);
});
test('BOM, CRLF, tab delimiters and invalid data',()=>{
  assert.deepEqual(parse('\uFEFF'+demo.replaceAll(',','\t').replaceAll('\n','\r\n')),sample);
  for(const s of ['0,1,1','-1,2,0','1,1,-2','1,0,0.0000001','1,=1,1','1,,2','1,NaN,0'])
    assert.throws(()=>rows('1,1,1\n'+s));
  assert.throws(()=>rows('1,2,1\n'.repeat(51)));
  assert.throws(()=>parse('bar,kg,loading\n1,1,1\n2,1,1'));
});
test('export contains selected rows, original line numbers and target bounds',()=>{
  const points=sample.slice(1,4);
  const lines=csv(points,region(points),decimal(5),'synthetic').trim().split('\r\n');
  assert.match(lines[1],/^synthetic,target,,5,.*unbounded/);
  assert.match(lines[2],/^synthetic,input,3,0.05,/);
  assert.equal(lines.filter(x=>x.startsWith('synthetic,input')).length,3);
  assert.ok(lines.every(line=>line.split(',').length===12));
});
test('100 deterministic parameter pairs produce curves inside the envelope',()=>{
  for(let i=1;i<=100;i++){
    const Q=i/7,K=(i%17+1)/19,loading=p=>Q*K*p/(1+K*p);
    const list=rows([0.01,0.3,2,6,20].map(p=>[p,loading(p).toFixed(6),0.000001].join(',')).join('\n'));
    const r=region(list);
    for(const p of [0.001,0.5,1.5,40]){
      const [lo,hi]=r.at(decimal(p));
      assert.ok(lo<=loading(p)&&hi>=loading(p));
    }
  }
});
