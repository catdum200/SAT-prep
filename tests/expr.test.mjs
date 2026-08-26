/**
 * Expression parser/evaluator tests. Run with: node tests/expr.test.mjs
 */
import { evaluateExpression as ev, formatResult as fr, asFraction, compile } from '../js/expr.js';
let pass=0, fail=0;
const near=(a,b,t=1e-9)=>Math.abs(a-b)<=t*Math.max(1,Math.abs(b));
function t(src, expected, opts){
  try{
    const got = ev(src, opts||{});
    const ok = typeof expected==='number' ? near(got,expected) : expected(got);
    if(ok){pass++;} else {fail++; console.log('FAIL', JSON.stringify(src), 'got', got, 'want', expected);}
  }catch(e){ fail++; console.log('ERR ', JSON.stringify(src), e.message); }
}
function terr(src, opts){
  try{ const g = ev(src, opts||{}); fail++; console.log('FAIL(expected error)', src, '=>', g); }
  catch(e){ pass++; }
}

// arithmetic + precedence
t('2+3*4', 14); t('(2+3)*4', 20); t('2^3^2', 512); t('-2^2', -4); t('(-2)^2', 4);
t('10/4', 2.5); t('7-3-2', 2); t('2*3/4', 1.5);
// unary / implicit
t('3(4)', 12); t('(2)(3)', 6); t('2(3+4)', 14);
t('2x', 10, {scope:{x:5}, vars:['x']});
t('3x^2', 27, {scope:{x:3}, vars:['x']});
t('2x+1', 7, {scope:{x:3}, vars:['x']});
t('-x', -4, {scope:{x:4}, vars:['x']});
// functions
t('sqrt(16)', 4); t('sqrt16', 4); t('abs(-7)', 7); t('|(-7)|', 7);
t('ln(e)', 1); t('log(1000)', 3); t('log2(8)', 3);
t('min(3,1,2)', 1); t('max(3,1,2)', 3);
t('nCr(5,2)', 10); t('nPr(5,2)', 20); t('5!', 120);
t('root(27,3)', 3); t('mod(-1,5)', 4);
t('cbrt(-8)', -2);
// odd roots of negatives
t('(-8)^(1/3)', -2);
// trig radians/degrees
t('sin(0)', 0);
t('sin(30)', 0.5, {angleMode:'deg'});
t('cos(60)', 0.5, {angleMode:'deg'});
t('tan(45)', 1, {angleMode:'deg'});
t('asin(0.5)', 30, {angleMode:'deg'});
t('sin(pi/2)', 1);
// percent
t('50%', 0.5); t('200*10%', 20);
// scientific notation
t('1.5e3', 1500); t('2e-3', 0.002);
// comparisons (graph use)
t('3=3', 1); t('3<2', 0);
// constants
t('pi', Math.PI, {}); t('2pi', 2*Math.PI);
// errors
terr('2+'); terr('sqrt('); terr('foo(2)'); terr('');
terr('x+1');  // unknown var without scope

// formatResult
const fchk=(v,want)=>{const g=fr(v); if(g===want)pass++; else {fail++;console.log('FAIL fmt',v,'got',g,'want',want);} };
fchk(0.1+0.2,'0.3'); fchk(1/3,'0.333333333333'); fchk(2,'2'); fchk(-5,'−5');
fchk(1e15,'1.000000e+15'); fchk(0,'0'); fchk(NaN,'Undefined'); fchk(Infinity,'∞');
// fractions
const f=asFraction(0.75); if(f&&f.n===3&&f.d===4)pass++;else{fail++;console.log('FAIL frac .75',f);}
const f2=asFraction(1/3); if(f2&&f2.n===1&&f2.d===3)pass++;else{fail++;console.log('FAIL frac 1/3',f2);}
if(asFraction(2)===null)pass++;else{fail++;console.log('FAIL frac int');}
// compile reuse for graphing
const c=compile('x^2-4', {vars:['x']});
if(c.eval({x:3})===5 && c.eval({x:0})===-4) pass++; else {fail++;console.log('FAIL compile reuse');}
if(c.variables.length===1 && c.variables[0]==='x') pass++; else {fail++;console.log('FAIL vars', c.variables);}

console.log(`\nexpr.js: ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
