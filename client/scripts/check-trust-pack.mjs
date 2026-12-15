// Self-check: trust pack pure logic (Phase 14). Run: node scripts/check-trust-pack.mjs
import { isLimitReached, isValidPin } from '../src/services/trustPack.js';

let passed = 0;
let failed = 0;
const check = (name, cond) => {
  if (cond) passed += 1;
  else { failed += 1; console.error('FAIL:', name); }
};

check('4-digit pin valid', isValidPin('1234'));
check('3-digit pin invalid', !isValidPin('123'));
check('5-digit pin invalid', !isValidPin('12345'));
check('letters invalid', !isValidPin('12a4'));
check('non-string invalid', !isValidPin(1234) && !isValidPin(null));

check('no limit = never locked', !isLimitReached({ limitMin: 0, usageSec: 99999 }));
check('under limit ok', !isLimitReached({ limitMin: 60, usageSec: 3599 }));
check('at limit locked', isLimitReached({ limitMin: 60, usageSec: 3600 }));
check('bonus extends limit', !isLimitReached({ limitMin: 60, usageSec: 3600, bonusMin: 30 }));
check('bonus exhausted locks again', isLimitReached({ limitMin: 60, usageSec: 5400, bonusMin: 30 }));

console.log(`trust-pack checks: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
