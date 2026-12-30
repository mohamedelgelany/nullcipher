/* تحقق من صحة كل الخوارزميات: متجهات اختبار منشورة + مقارنة مع مكتبة node:crypto */
import crypto from 'node:crypto';
import { load } from './load.mjs';

const CC = load(['util', 'caesar', 'playfair', 'hill', 'des', 'aes', 'rsa', 'hash', 'md5', 'attack']);
const U = CC.util;
const rows = [];
const ok = (name, pass, detail) => rows.push({ name, pass: !!pass, detail });

// ---------- قيصر ----------
ok('Caesar: HELLO +3 = KHOOR', CC.Caesar.encrypt('HELLO', 3).output === 'KHOOR', CC.Caesar.encrypt('HELLO', 3).output);
ok('Caesar: ATTACKATDAWN +3 = DWWDFNDWGDZQ', CC.Caesar.encrypt('ATTACKATDAWN', 3).output === 'DWWDFNDWGDZQ', CC.Caesar.encrypt('ATTACKATDAWN', 3).output);
ok('Caesar: عربي يعود كما هو', CC.Caesar.decrypt(CC.Caesar.encrypt('أمن المعلومات', 7).output, 7).output === 'أمن المعلومات', CC.Caesar.encrypt('أمن المعلومات', 7).output);
ok('Caesar: كسر القوة الغاشمة يجد الإزاحة', CC.Caesar.bruteForce('KHOOR').some(r => r.shift === 3 && r.text === 'HELLO'), '25 إزاحة');

// ---------- بلايفير ----------
const pf = CC.Playfair.encrypt('HIDETHEGOLDINTHETREESTUMP', 'PLAYFAIR EXAMPLE').output;
ok('Playfair: متجه مرجعي (PLAYFAIR EXAMPLE)', pf === 'BMODZBXDNABEKUDMUIXMMOUVIF', pf);
const pf2 = CC.Playfair.encrypt('BALLOON', 'MONARCHY').output;
ok('Playfair: BALLOON + MONARCHY = IBSUPMNA (محسوب يدويًا)', pf2 === 'IBSUPMNA', pf2);
ok('Playfair: فك التشفير يعيد النص (مع X الحشو)', CC.Playfair.decrypt(pf, 'PLAYFAIR EXAMPLE').output === 'HIDETHEGOLDINTHETREXESTUMP', CC.Playfair.decrypt(pf, 'PLAYFAIR EXAMPLE').output);
ok('Playfair: عربي 6×6 يعود سليمًا', CC.Playfair.decrypt(CC.Playfair.encrypt('امن المعلومات', 'مفتاح').output, 'مفتاح').output.startsWith('امن'), CC.Playfair.encrypt('امن المعلومات', 'مفتاح').output);

// ---------- هيل ----------
const hl = CC.Hill.encrypt('ACT', '6 24 1; 13 16 10; 20 17 15').output;
ok('Hill: ACT + مصفوفة 3×3 = POH', hl === 'POH', hl);
ok('Hill: فك التشفير يعيد ACT', CC.Hill.decrypt(hl, '6 24 1; 13 16 10; 20 17 15').output === 'ACT', CC.Hill.decrypt(hl, '6 24 1; 13 16 10; 20 17 15').output);
ok('Hill: عربي 29 رمزًا يعود سليمًا', CC.Hill.decrypt(CC.Hill.encrypt('امن', '3 3; 2 5').output, '3 3; 2 5').output.startsWith('امن'), CC.Hill.encrypt('امن', '3 3; 2 5').output);

// ---------- DES ----------
const d1 = CC.DES.encryptBlock('133457799BBCDFF1', '0123456789ABCDEF').hex;
ok('DES: FIPS 46-3 (key 133457799BBCDFF1)', d1 === '85E813540F0AB405', d1);
const d2 = CC.DES.encryptBlock('0123456789ABCDEF', '4E6F772069732074').hex;
ok('DES: "Now is t" (key 0123456789ABCDEF) = 3FA40E8A984D4815', d2 === '3FA40E8A984D4815', d2);
const d3 = CC.DES.encryptBlock('0E329232EA6D0D73', '8787878787878787').hex;
ok('DES: key 0E329232EA6D0D73 / 8787878787878787 = 0000000000000000', d3 === '0000000000000000', d3);
let desFuzz = 0, desFail = 0;
for (let i = 0; i < 25; i++) {
  const key = crypto.randomBytes(8).toString('hex');
  const pt = crypto.randomBytes(8).toString('hex');
  const mine = CC.DES.encryptBlock(key, pt).hex;
  const cph = crypto.createCipheriv('des-ecb', Buffer.from(key, 'hex'), null);
  cph.setAutoPadding(false);
  const ref = Buffer.concat([cph.update(Buffer.from(pt, 'hex')), cph.final()]).toString('hex').toUpperCase();
  desFuzz++; if (mine !== ref) { desFail++; if (desFail === 1) ok('DES: مقارنة عشوائية مع node:crypto', false, key + ' ' + pt + ' ' + mine + ' != ' + ref); }
}
ok('DES: 25 بلوك عشوائي مقابل node:crypto des-ecb', desFail === 0, desFail ? desFail + ' فشل' : '25/25');
ok('DES: نص عربي ذهابًا وعودة', CC.DES.decryptText(CC.DES.encryptText('أمن المعلومات', '133457799BBCDFF1').output, '133457799BBCDFF1').output === 'أمن المعلومات', 'AES/DES PKCS#7');

// ---------- AES ----------
const a1 = CC.AES.encryptBlock(CC.AES.normalizeKey('000102030405060708090a0b0c0d0e0f'), U.hexToBytes('00112233445566778899aabbccddeeff')).hex;
ok('AES-128: FIPS-197 Appendix C.1', a1 === '69C4E0D86A7B0430D8CDB78070B4C55A', a1);
const a2 = CC.AES.encryptBlock(CC.AES.normalizeKey('000102030405060708090a0b0c0d0e0f1011121314151617'), U.hexToBytes('00112233445566778899aabbccddeeff')).hex;
ok('AES-192: FIPS-197 Appendix C.2', a2 === 'DDA97CA4864CDFE06EAF70A0EC0D7191', a2);
const a3 = CC.AES.encryptBlock(CC.AES.normalizeKey('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'), U.hexToBytes('00112233445566778899aabbccddeeff')).hex;
ok('AES-256: FIPS-197 Appendix C.3', a3 === '8EA2B7CA516745BFEAFC49904B496089', a3);
let aesFuzz = 0, aesFail = 0;
for (const [len, algo] of [[16, 'aes-128-ecb'], [24, 'aes-192-ecb'], [32, 'aes-256-ecb']]) {
  for (let i = 0; i < 8; i++) {
    const key = crypto.randomBytes(len).toString('hex');
    const pt = crypto.randomBytes(16).toString('hex');
    const mine = CC.AES.encryptBlock(CC.AES.normalizeKey(key), U.hexToBytes(pt)).hex;
    const cph = crypto.createCipheriv(algo, Buffer.from(key, 'hex'), null);
    cph.setAutoPadding(false);
    const ref = Buffer.concat([cph.update(Buffer.from(pt, 'hex')), cph.final()]).toString('hex').toUpperCase();
    aesFuzz++; if (mine !== ref) { aesFail++; if (aesFail === 1) ok('AES: مقارنة عشوائية', false, algo + ' ' + key + ' ' + mine + ' != ' + ref); }
  }
}
ok('AES: 24 بلوك عشوائي (128/192/256) مقابل node:crypto', aesFail === 0, aesFail ? aesFail + ' فشل' : aesFuzz + '/' + aesFuzz);
ok('AES: نص عربي ذهابًا وعودة', CC.AES.decryptText(CC.AES.encryptText('أمن المعلومات', '000102030405060708090a0b0c0d0e0f').output, '000102030405060708090a0b0c0d0e0f').output === 'أمن المعلومات', 'PKCS#7');

// ---------- RSA ----------
const rk = CC.RSA.fromPrimes(61, 53, 17);
const rc = CC.RSA.encryptNumber(65, rk).toString();
ok('RSA: p=61 q=53 e=17، m=65 → c=2790', rc === '2790', rc + ' / d=' + rk.d);
ok('RSA: فك 2790 يعيد 65', CC.RSA.decryptNumber(2790n, rk).toString() === '65', 'm=65');
const gen = CC.RSA.generateKeys(22);
const rt = CC.RSA.decryptText(CC.RSA.encryptText('أمن المعلومات Information Security', gen).output, gen).output;
ok('RSA: نص عربي/إنجليزي ذهابًا وعودة بمفتاح مولّد', rt === 'أمن المعلومات Information Security', 'p=' + gen.p + ' q=' + gen.q + ' n=' + gen.n + ' e=' + gen.e + ' d=' + gen.d);

// ---------- الهاش ----------
const s1 = CC.Hash.sha256('abc').hex.toLowerCase();
ok('SHA-256("abc")', s1 === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', s1);
const s2 = CC.Hash.sha256('').hex.toLowerCase();
ok('SHA-256("") = e3b0c442...b855', s2 === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', s2);
const long = 'a'.repeat(1000000);
ok('SHA-256(مليون حرف a) مقابل node:crypto', CC.Hash.sha256(long).hex.toLowerCase() === crypto.createHash('sha256').update(long).digest('hex'), 'طول 1,000,000');
const av = CC.Hash.avalanche('Information Security', 0);
ok('الانهيار: تغيير حرف واحد يغيّر ~128 بت', av.diff > 90 && av.diff < 170, av.diff + '/256 بت (' + av.percent.toFixed(1) + '%)');

// ---------- MD5 (RFC 1321) ----------
const md5 = (x) => CC.MD5.hash(x).toLowerCase();
ok('MD5("") = d41d8cd98f00b204e9800998ecf8427e', md5('') === 'd41d8cd98f00b204e9800998ecf8427e', md5(''));
ok('MD5("abc") = 900150983cd24fb0d6963f7d28e17f72', md5('abc') === '900150983cd24fb0d6963f7d28e17f72', md5('abc'));
ok('MD5("message digest") = f96b697d7cb7938d525a2f31aaf161d0', md5('message digest') === 'f96b697d7cb7938d525a2f31aaf161d0', md5('message digest'));
const digits80 = '1234567890'.repeat(8);
ok('MD5(80 digits) = 57edf4a22be3c955ac49da2e2107b67a', md5(digits80) === '57edf4a22be3c955ac49da2e2107b67a', md5(digits80));
ok('MD5 Arabic text matches node:crypto', md5('أمن المعلومات') === crypto.createHash('md5').update('أمن المعلومات', 'utf8').digest('hex'), md5('أمن المعلومات'));

// ---------- published MD5 collision pair (Wang, Feng, Lai, Yu 2004) ----------
const HEX_A = 'd131dd02c5e6eec4693d9a0698aff95c2fcab58712467eab4004583eb8fb7f89'
  + '55ad340609f4b30283e488832571415a085125e8f7cdc99fd91dbdf280373c5b'
  + 'd8823e3156348f5bae6dacd436c919c6dd53e2b487da03fd02396306d248cda0'
  + 'e99f33420f577ee8ce54b67080a80d1ec69821bcb6a8839396f9652b6ff72a70';
const HEX_B = 'd131dd02c5e6eec4693d9a0698aff95c2fcab50712467eab4004583eb8fb7f89'
  + '55ad340609f4b30283e4888325f1415a085125e8f7cdc99fd91dbd7280373c5b'
  + 'd8823e3156348f5bae6dacd436c919c6dd53e23487da03fd02396306d248cda0'
  + 'e99f33420f577ee8ce54b67080280d1ec69821bcb6a8839396f965ab6ff72a70';
const toBytes = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
const collA = toBytes(HEX_A);
const collB = toBytes(HEX_B);
const mdA = CC.MD5.hash(collA);
const mdB = CC.MD5.hash(collB);
ok('MD5 collision pair: both blocks hash to 79054025255fb1a26e4bc422aef54eb4', mdA === '79054025255fb1a26e4bc422aef54eb4' && mdB === mdA, mdA);
ok('MD5 collision pair: the blocks really differ', collA.some((v, i) => v !== collB[i]), Array.from(collA).filter((v, i) => v !== collB[i]).length + ' differing bytes of 128');
ok('SHA-256 separates the same pair', CC.Hash.sha256(collA).hex !== CC.Hash.sha256(collB).hex, 'two different digests');
ok('MD5 collision extends: the same suffix keeps both digests equal', CC.MD5.hash(Uint8Array.from([...collA, 0x21, 0x42])) === CC.MD5.hash(Uint8Array.from([...collB, 0x21, 0x42])), 'identical chaining state, identical suffix');
const tamperedB = Uint8Array.from(collB);
tamperedB[60] ^= 0xff;
ok('one changed byte in block B breaks the collision', CC.MD5.hash(collA) !== CC.MD5.hash(tamperedB), 'digests separate');

// ---------- AES avalanche, computed over 32 flipped bits ----------
const avKey = Uint8Array.from({ length: 16 }, (_, i) => i);
const avPlain = Uint8Array.from(Array.from('Attack at dawn!!').map((c) => c.charCodeAt(0)));
const bitsOf = (x) => { let n = 0; while (x) { n += x & 1; x >>= 1; } return n; };
let avTotal = 0, avMin = 999, avMax = 0, avRuns = 0;
for (let bit = 0; bit < 128; bit += 4) {
  const flipped = Uint8Array.from(avPlain);
  flipped[bit >> 3] ^= 1 << (7 - (bit & 7));
  const c1 = CC.AES.encryptBytesECB(avKey, avPlain);
  const c2 = CC.AES.encryptBytesECB(avKey, flipped);
  let diff = 0;
  for (let i = 0; i < 16; i++) diff += bitsOf(c1[i] ^ c2[i]);
  avTotal += diff; avRuns++;
  avMin = Math.min(avMin, diff); avMax = Math.max(avMax, diff);
}
const avMean = avTotal / avRuns;
ok('AES avalanche: mean near 64 of 128 bits', avMean > 54 && avMean < 76, avMean.toFixed(1) + '/128 over ' + avRuns + ' flips');
ok('AES avalanche: no flip stays local', avMin > 34, 'range ' + avMin + '..' + avMax + ' of 128');

// ---------- attack helpers ----------
const enPlain = 'Cryptography is the practice of writing and solving codes. A cipher turns a readable message into an unreadable one, and the key is the small piece of secret that makes the transformation reversible.';
const enCipher = CC.Caesar.encrypt(enPlain, 7).output;
const enBest = CC.Attack.bestShift(enCipher, 'en');
ok('Frequency analysis recovers shift 7', enBest.shift === 7, 'shift ' + enBest.shift + ', chi-squared ' + enBest.score.toFixed(0));
const arPlain = 'الأمن المعلوماتي لا يبدأ من الجهاز بل من فهمك للتهديدات التي تحيط بالبيانات، والحماية الحقيقية تقوم على مفاتيح طويلة وملح مختلف لكل مستخدم.';
const arCipher = CC.Caesar.encrypt(arPlain, 9, 'ar').output;
const arBest = CC.Attack.bestShift(arCipher, 'ar');
ok('Frequency analysis recovers Arabic shift 9', arBest.shift === 9, 'shift ' + arBest.shift + ', chi-squared ' + arBest.score.toFixed(0));
ok('Caesar challenge 1 decrypts back to its plaintext', CC.Caesar.decrypt(enCipher, 7, 'en').output === enPlain, 'round trip');
const iterA = CC.Attack.iteratedHash('letmein', 'a1b2c3d4e5f60718', 5000);
ok('iterated hash: 5,000 iterations is deterministic', iterA === CC.Attack.iteratedHash('letmein', 'a1b2c3d4e5f60718', 5000), iterA.slice(0, 16) + '…');
ok('iterated hash: a different salt gives a different hash', iterA !== CC.Attack.iteratedHash('letmein', '0102030405060708', 5000), 'salt matters');
const fastHit = CC.Attack.attackFast(CC.Hash.sha256('letmein').hex);
ok('dictionary attack finds letmein in the fast scheme', fastHit.found === 'letmein', 'guess ' + fastHit.guesses + ' of ' + fastHit.size);
const slowHit = CC.Attack.attackSlow(CC.Attack.iteratedHash('letmein', 'a1b2c3d4e5f60718', 2000), 'a1b2c3d4e5f60718', 2000);
ok('dictionary attack also works on the salted slow scheme', slowHit.found === 'letmein', 'guess ' + slowHit.guesses + ' at 2,000 iterations');
ok('English frequencies sum to ~100%', Math.abs(Object.values(CC.Attack.EN).reduce((a, b) => a + b, 0) - 100) < 0.5, Object.values(CC.Attack.EN).reduce((a, b) => a + b, 0).toFixed(2) + '%');


const failed = rows.filter(r => !r.pass);
for (const r of rows) console.log((r.pass ? 'PASS  ' : 'FAIL  ') + r.name + '   [' + r.detail + ']');
console.log('\n' + (rows.length - failed.length) + '/' + rows.length + ' اختبارًا ناجحًا');
process.exit(failed.length ? 1 : 0);
