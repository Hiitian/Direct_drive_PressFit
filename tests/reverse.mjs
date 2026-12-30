import assert from 'node:assert/strict';
import fs from 'node:fs';

const get = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const DB = JSON.parse(get('data.json'));
const {solve, fresh, designFits, Fits286} = new Function('DB',
  [get('model.js'), get('fits.js'), get('inverse.js')].join('\n') +
  ';return {solve,fresh,designFits,Fits286}')(DB);
assert.deepEqual(Fits286.get('s', 's6', 25), {lo: 35, hi: 48});
assert.deepEqual(Fits286.get('h', 'H7', 25), {lo: 0, hi: 21});

const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(b)), a + ' != ' + b);
const g = 9.80665;
const targets = {tMin: .5, fMax: 200 * g, fMin: 0, n: 1, grid: 1, check: true};
const steel = {e: 207, nu: .29, sy: 420, upper: ''};
const round = {
  ...fresh(), shape: 0, ds: [25, .048, .035], dh: [25, .021, 0], D: 50, L: 30,
  ms: .15, mt: '', sO: {...steel}, hO: {...steel}, rough: false
};
const load = {...targets, tMin: 180, fMax: 5500 * g};

// Rz corrections are diametral, in micrometres. Rounding before subtracting
// the loss or applying it to both the radius and diameter changes these ratios.
const ref = solve(round);
near(ref.loss, 0);
near(ref.rows[0].force, 52675.084022740055);
near(ref.rows[1].torque, 192.09821410325083);
const rough = {...round, rough: true, rzS: 2, rzH: 8, kRz: .4};
const corrected = solve(rough);
near(corrected.loss, 4);
for (const [i, row] of corrected.rows.entries()) {
  const orig = ref.rows[i];
  near(row.del, orig.del);
  near(row.eff, orig.del - 4);
  const fraction = row.eff / orig.del;
  for (const k of ['p', 'force', 'torque', 'stressS', 'stressH']) near(row[k], orig[k] * fraction);
  for (const k of ['criticalS', 'criticalH']) near(row[k], orig[k] + corrected.loss);
  near(row.extra, orig.extra * fraction ** 2);
}
near(solve({...rough, kRz: .8}).loss, 8);
near(solve({...rough, rough: false}).rows[0].force, ref.rows[0].force);
const clipped = solve({...rough, ds: [25, .025, .023]});
for (const row of clipped.rows) {
  assert.ok(row.del > 0);
  near(row.eff, Math.max(0, row.del - clipped.loss));
}
for (const k of ['p', 'force', 'torque', 'stressS', 'stressH', 'extra']) near(clipped.rows[1][k], 0);
assert.ok(!solve({...rough, rzS: -1}).rows);

// Re-run the forward model on every candidate. In particular, replacing a
// tolerance on a D shaft changes both contact angles and the flat clearance.
let count = 0;
function verifyBand(side, code, dims) {
  const [nom, hi, lo] = dims.map(Number);
  const band = Fits286.get(side, code, nom);
  assert.ok(band, 'Missing tolerance zone ' + code);
  near(hi * 1000, band.hi);
  near(lo * 1000, band.lo);
}
function design(input, goal) {
  const before = structuredClone(input);
  const out = designFits(input, goal);
  assert.deepEqual(input, before, 'designFits mutated the current fit');
  for (const item of [out.custom, ...out.fixed ?? [], ...out.pairs ?? []].filter(Boolean)) {
    const r = solve(item.x);
    assert.ok(r.rows, JSON.stringify(r.errors));
    assert.equal(item.x.shape, input.shape);
    if (item.x.shape === 2) assert.ok(r.gmin > 0);
    if (item !== out.custom) verifyBand('s', item.shaft, item.x.ds);
    if (item === out.custom || out.fixed?.includes(item)) {
      assert.deepEqual(item.x.dh.map(Number), input.dh.map(Number));
    } else verifyBand('h', item.hole, item.x.dh);
    for (const [i, row] of r.rows.entries()) {
      for (const k of ['force', 'torque', 'stressS', 'stressH', 'eff']) near(item.r.rows[i][k], row[k]);
      assert.ok(row.force <= goal.fMax + 1e-6);
      assert.ok(row.force >= goal.fMin - 1e-6);
      assert.ok(row.torque >= goal.tMin - 1e-8);
      if (goal.check) {
        assert.ok(row.stressS * goal.n <= r.mats.s.sy + 1e-6);
        assert.ok(row.stressH * goal.n <= r.mats.h.sy + 1e-6);
      }
    }
    count++;
  }
  return out;
}

// Bounds are shaft deviations in µm, ordered as on a drawing (upper, lower).
function bounds(input, goal, hi, lo) {
  const out = design(input, goal);
  assert.ok(out.custom, out.error || 'Expected a custom shaft interval');
  const [nom, upper, lower] = out.custom.x.ds.map(Number);
  near(nom, Number(input.ds[0]));
  near(upper * 1000, hi);
  near(lower * 1000, lo);
  return out;
}
const standard = bounds(round, load, 49, 35);
assert.ok(standard.fixed.length && standard.pairs.length, 'Expected standard fits at Ø25');
assert.ok(standard.fixed.some(c => String(c.shaft) === 's6'), 'Ø25 H7/s6 must pass');
bounds(round, {...load, grid: .1}, 49.1, 34.2);
bounds(rough, load, 53, 39);
bounds(round, {...load, n: 1.5}, 38, 35); // hub strength limits maximum interference
bounds(round, {...load, fMin: 18000}, 49, 38);
bounds({...round, mt: .12}, load, 49, 38);
const tube = bounds({...round, shape: 1, di: 15}, load, 61, 40);
near(tube.custom.r.rows[0].stressS, 416.27472527472526);
assert.ok(!design({...round, dh: [25, .06, 0]}, load).custom);

const p06 = fresh();
const d = bounds(p06, targets, 20, 19);
near(d.custom.r.rows[0].force / g, 148.55027037880637);
near(d.custom.r.rows[1].torque, .5764797220526624);
// +21 µm exceeds 205 MPa. The narrower interval works only at 0.1 µm.
assert.ok(!design(p06, {...targets, tMin: .8}).custom);
bounds(p06, {...targets, tMin: .8, grid: .1}, 20.9, 20.6);
assert.ok(!design(p06, {...targets, tMin: 1, grid: .1}).custom);
// A +20 µm lower shaft deviation would leave precisely zero flat clearance.
assert.ok(!design({...p06, wh: [3.5, .02, -.0225]}, targets).custom);

function rejected(input, goal) {
  const out = designFits(input, goal);
  assert.ok(!out.custom && !out.fixed?.length && !out.pairs?.length);
}
rejected({...round, L: 0}, load);
rejected({...round, mt: 0}, load);
rejected({...round, ms: 0, mt: .15}, {...load, fMin: 100});
rejected(round, {...load, n: .9});
rejected(round, {...load, fMin: load.fMax + 1});
for (const side of ['s', 'h']) {
  const missing = {...round, [side]: {...round[side], sy: null}, [side + 'O']: {...steel, sy: ''}};
  rejected(missing, load);
  bounds(missing, {...load, check: false}, 49, 35);
}
console.log('OK roughness, reverse bounds, invalid requests and', count, 'forward checks.');
