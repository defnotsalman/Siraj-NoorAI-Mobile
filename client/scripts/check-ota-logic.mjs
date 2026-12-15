import assert from 'node:assert';
import { compareVersions, decideOtaAction } from '../src/services/otaLogic.js';

assert.equal(compareVersions('1.2.4', '1.2.3'), 1);
assert.equal(compareVersions('1.2.3', '1.2.3'), 0);
assert.equal(compareVersions('1.2.2', '1.2.3'), -1);
assert.equal(compareVersions('1.10.0', '1.9.9'), 1);

// Not newer -> nothing
assert.equal(decideOtaAction('1.2.3', '1.2.3', []).action, 'none');
assert.equal(decideOtaAction('1.2.2', '1.2.3', []).action, 'none');
// Newer, not downloaded -> download
assert.equal(decideOtaAction('1.2.4', '1.2.3', []).action, 'download');
// Newer, already downloaded ok -> RE-QUEUE (the old bug returned 'none' here)
assert.equal(decideOtaAction('1.2.4', '1.2.3', [{ version: '1.2.4', status: 'success', id: 'a' }]).action, 'queue-existing');
assert.equal(decideOtaAction('1.2.4', '1.2.3', [{ version: '1.2.4', status: 'pending', id: 'a' }]).action, 'queue-existing');
// Newer, previous attempt errored/rolled back -> delete + fresh download
assert.equal(decideOtaAction('1.2.4', '1.2.3', [{ version: '1.2.4', status: 'error', id: 'a' }]).action, 'redownload');
assert.equal(decideOtaAction('1.2.4', '1.2.3', [{ version: '1.2.4', status: 'deleted', id: 'a' }]).action, 'redownload');
// Other versions in list don't interfere
assert.equal(decideOtaAction('1.2.4', '1.2.3', [{ version: '1.2.3', status: 'success', id: 'b' }]).action, 'download');

console.log('ota-logic: 11/11 pass');
