import test from 'node:test';
import assert from 'node:assert/strict';
import { selectCatalog, splitCartKey, hasRequiredOptions } from '../src/lib/storefrontSafety.ts';
const sample = [{id:'demo'}];
test('live catalog succeeds even when empty and is never auto-seeded', () => {
  assert.deepEqual(selectCatalog({status:'fulfilled', value:{products:[]}},sample),{products:[],available:true});
  assert.deepEqual(selectCatalog({status:'fulfilled', value:{products:[{id:'live'}]}},sample),{products:[{id:'live'}],available:true});
});
test('outage or malformed payload is preview only', () => {
  for (const result of [{status:'rejected',reason:new Error('502')},{status:'fulfilled',value:null},{status:'fulfilled',value:{products:null}}]) {
    assert.deepEqual(selectCatalog(result,sample),{products:sample,available:false});
  }
});
test('all selected cart options survive decoding', () => {
  assert.deepEqual(splitCartKey('a|color:red|size:large'),{productId:'a',variationsStr:'color:red|size:large'});
  assert.deepEqual(splitCartKey('a'),{productId:'a',variationsStr:''});
});
test('required product options cannot be skipped or invalid', () => {
  const vars=[{id:'color',options:[{id:'red'}]},{id:'size',options:[{id:'large'}]}];
  assert.equal(hasRequiredOptions(vars,{color:'red',size:'large'}),true);
  assert.equal(hasRequiredOptions(vars,{color:'red'}),false);
  assert.equal(hasRequiredOptions(vars,{color:'blue',size:'large'}),false);
  assert.equal(hasRequiredOptions([],undefined),true);
});
