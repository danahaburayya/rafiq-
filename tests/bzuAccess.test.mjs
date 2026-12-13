import assert from 'node:assert/strict';
import { BZU_CONFIG, isAllowedBzuEmail } from '../src/config/bzu.js';
assert.equal(BZU_CONFIG.universityName, 'Birzeit University');
assert.equal(isAllowedBzuEmail('student@example.com'), false);
assert.equal(isAllowedBzuEmail(''), false);
console.log('BZU access configuration tests passed (no domain is allowlisted by default).');
