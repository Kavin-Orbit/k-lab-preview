// Storage tests (spec section 6): backup → clear → restore; migration from older schema; rejection of bad files.
import 'fake-indexeddb/auto';
import * as S from '../src/store.js';
const results = []; const check = (n, ok, d = '') => { results.push({ module: 'Storage', name: n, pass: ok, value: d }); console.log(`${ok ? 'PASS' : 'FAIL'}  [Storage] ${n}${d ? ' — ' + d : ''}`); };
const deep = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// seed
const exps = Array.from({ length: 25 }, (_, i) => ({ id: 'e' + i, sim: i % 2 ? 'kepler' : 'pendulum', createdAt: 1700000000000 + i, params: { x: i * 1.5, note: 'θ₁ = 120°, ½mv², ✓' } }));
for (const e of exps) await S.put('experiments', e);
await S.put('settings', { id: 'prefs', reducedMotion: true });
await S.put('notes', { id: 'n1', title: 'Lab', body: '$E=mc^2$ — unicode ✓ 測試' });
const backup = JSON.parse(JSON.stringify(await S.exportBackup('2.0.0-m1')));   // through a real JSON round-trip
// clear everything (simulates clearing site data)
for (const s of S.STORES) await S.clear(s);
check('Data cleared before restore', (await S.all('experiments')).length === 0);
const counts = await S.restoreBackup(backup);
const back = await S.all('experiments');
check('Backup → clear → restore: item counts match', counts.experiments === 25 && counts.notes === 1 && counts.settings === 1, JSON.stringify(counts));
check('Backup → clear → restore: content identical (incl. Unicode)', deep(back.sort((a, b) => a.id.localeCompare(b.id)), [...exps].sort((a, b) => a.id.localeCompare(b.id))) && (await S.get('notes', 'n1')).body.includes('測試'));
// older schema migration
const old = { app: 'K-Lab', schema: 0, data: { experiments: [{ id: 'old1', sim: 'kepler', params: {} }], notes: [], settings: [] } };
await S.restoreBackup(old);
const m = await S.get('experiments', 'old1');
check('Restore of older-version backup migrates data', m && m.createdAt === 0 && Array.isArray(await S.all('progress')));
// rejections
let r1 = false; try { await S.restoreBackup({ hello: 1 }); } catch (e) { r1 = /not a K-Lab backup/.test(e.message); }
check('Rejects a file that is not a K-Lab backup', r1);
let r2 = false; try { await S.restoreBackup({ app: 'K-Lab', schema: 99, data: {} }); } catch (e) { r2 = /newer version/.test(e.message); }
check('Rejects a backup from a newer app version (no data loss)', r2 && (await S.get('experiments', 'old1')) !== undefined);
const ok = results.every(r => r.pass); console.log(`\n${results.filter(r => r.pass).length}/${results.length} storage checks passed`);
import fs from 'fs'; fs.mkdirSync('reports', { recursive: true }); fs.writeFileSync('reports/storage.json', JSON.stringify(results, null, 1));
process.exit(ok ? 0 : 1);
