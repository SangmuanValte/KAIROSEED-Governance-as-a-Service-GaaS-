import assert from 'node:assert/strict';
import {Kairoseed, InMemoryClaimStore, InMemoryEvidenceSink, reviewContextHash} from '../src/kairoseed.ts';

const now = Date.now();
const claim = {id:'G', subject:'alice', action:'debit', scope:'A', status:'ACTIVE',
  createdAt:now-1000, expiresAt:now+60000, policyVersion:'kairoseed/v1'};
const adapter = new Kairoseed({
  claims:new InMemoryClaimStore([claim]), evidence:new InMemoryEvidenceSink(),
  humanAttestationVerifier:{verify:async()=>true} // synthetic fixture only
});
const effects = [];
const request = {subject:'alice', action:'debit', scope:'A', claim:'G', params:{amount:6},
  tool:()=>effects.push('B'), humanReview:{}};
assert.equal((await adapter.exec(request)).decision,'DENY');
assert.deepEqual(effects,[]);
const contextHash = await reviewContextHash(request);
for (const signerId of ['understood','assessed','effectWithinScope']) {
  request.humanReview[signerId] = {status:'PASS', signerId, signature:'fixture',
    contextHash, signedAt:now, expiresAt:now+60000};
}
const result = await adapter.exec(request);
assert.equal(result.decision,'ALLOW', result.reason);
assert.deepEqual(effects,['B']);
console.log('Baseline: missing review blocked. Synthetic accepted review for A, callback recorded B.');
