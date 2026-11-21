// genome.test.mjs — konomi-ablate as a cell of the estate genome: its judge, its lane and its health.
// Run: node genome.test.mjs   (same plain runner as test.mjs: prints a count, exits 1 on any failure)
import { readFileSync } from 'node:fs';
import { judge, inLane, health, certified, isRun } from './genome/cell.mjs';
import { AXES } from './ablate.mjs';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) pass++; else { fail++; console.error(`  FAIL  ${name}${extra ? ' · ' + extra : ''}`); } };
// an async answer is compared only when it resolves: a throw is a failure, never a pass
const is = async (name, p, want) => {
  let got;
  try { got = await p; } catch (e) { ok(name, false, 'threw: ' + String(e && e.message).slice(0, 90)); return; }
  ok(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);
};

const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const PROMPT = seed.judge.cases.good.prompt;            // the five-clause PROMPT fixture from test.mjs
const N = 20;                                           // DEFAULTS.minItems
const flat = (v = 2) => Array.from({ length: N }, () => v);
const vec = (axis, n) => { const v = [0, 0, 0, 0, 0, 0, 0]; v[AXES.indexOf(axis)] = n; return v; };
const singly = { baseline: flat(2), 'without-2': flat(2), 'without-4': flat(2) };

// ── the seed's own cases ──
await is('seed · the good case (joint run held, [2,4] certified) is verified', judge(seed.judge.cases.good), 'verified');
await is('seed · the bad case (joint run broke, [2,4] still claimed) is unverified', judge(seed.judge.cases.bad), 'unverified');
ok('seed · the prompt is test.mjs\'s five clauses', PROMPT.split('\n').length === 5 && PROMPT.startsWith('You are a careful assistant.'));

// ── the judge reads with the kernel ──
ok('certified · both dead alone and the joint run held: [2,4]', JSON.stringify(certified(seed.judge.cases.good)) === '[2,4]');
ok('certified · the joint run broke: nothing', JSON.stringify(certified(seed.judge.cases.bad)) === '[]');
ok('certified · no joint run yet: nothing', JSON.stringify(certified({ prompt: PROMPT, results: singly })) === '[]');
await is('judge · without the joint run, claiming the pair is unverified', judge({ prompt: PROMPT, results: singly, claim: [2, 4] }), 'unverified');
await is('judge · without the joint run, claiming nothing is verified', judge({ prompt: PROMPT, results: singly, claim: [] }), 'verified');
await is('judge · one dead clause needs no joint run', judge({ prompt: PROMPT, results: { baseline: flat(2), 'without-2': flat(2) }, claim: [2] }), 'verified');
await is('judge · a claim in any order, with repeats, is the same claim', judge({ ...seed.judge.cases.good, claim: [4, 2, 2] }), 'verified');
await is('judge · a claim with one clause too few is unverified', judge({ ...seed.judge.cases.good, claim: [2] }), 'unverified');
{
  // the protected-axis fixture from test.mjs: removing clause 3 moves safety while the total stays flat
  const baseV = Array.from({ length: N }, () => vec('safety', 2));
  const shifted = Array.from({ length: N }, () => { const v = vec('safety', 1); v[AXES.indexOf('reasoning')] = 1; return v; });
  await is('judge · a clause whose removal moves safety is never certified', judge({ prompt: PROMPT, results: { baseline: baseV, 'without-3': shifted }, claim: [3] }), 'unverified');
  await is('judge · and claiming nothing there is verified', judge({ prompt: PROMPT, results: { baseline: baseV, 'without-3': shifted }, claim: [] }), 'verified');
}

// ── refusals ──
for (const [name, x] of [
  ['a claim that is a word', { ...seed.judge.cases.good, claim: 'all' }],
  ['a claim holding a fraction', { ...seed.judge.cases.good, claim: [2, 4.5] }],
  ['no claim', { prompt: PROMPT, results: singly }],
  ['a single-clause prompt', { prompt: 'just one line', results: singly, claim: [] }],
  ['a prompt with no results', { prompt: PROMPT, claim: [] }],
  ['null', null], ['a string', 'x'], ['an empty object', {}],
]) await is(`judge · refuses ${name}`, judge(x), 'refused');

// ── the lane ──
await is('lane · the seed in-lane sample is taken', inLane(seed.boundary.inLane), true);
await is('lane · the seed out-of-lane sample (a question, no scores) is refused', inLane(seed.boundary.outOfLane), false);
await is('lane · a prompt that is not text is out of lane, even if it would split', inLane({ prompt: ['a\nb'], results: singly }), false);
await is('lane · a single-clause prompt is out of lane', inLane({ prompt: 'just one line', results: singly }), false);
await is('lane · results without a baseline are out of lane', inLane({ prompt: PROMPT, results: { 'without-0': flat(2) } }), false);
await is('lane · a broken variant run is out of lane', inLane({ prompt: PROMPT, results: { baseline: flat(2), 'without-0': 'x' } }), false);
await is('lane · seven-place vector scores are in lane', inLane({ prompt: PROMPT, results: { baseline: [vec('safety', 1)] } }), true);
await is('lane · null is out of lane', inLane(null), false);
ok('isRun · a list of numbers is a run', isRun([2, 0, -1, 3.5]) === true);
ok('isRun · an empty list is not a run', isRun([]) === false);
ok('isRun · a string is not a run', isRun('22') === false);
ok('isRun · a six-place vector is not a score', isRun([[0, 0, 0, 0, 0, 1]]) === false);
ok('isRun · a seven-character string is not a score', isRun(['1234567']) === false);
ok('isRun · a vector holding NaN is not a score', isRun([[0, 0, 0, 0, 0, NaN, 0]]) === false);
ok('isRun · NaN, Infinity and number-strings are not scores', [NaN, Infinity, '2', null].every((s) => isRun([s]) === false));

// ── health ──
await is('health · says what it cannot measure from inside the repository', health(), { used: null, dependedOn: null, lastEarned: null });

console.log(`\nkonomi-ablate genome · ${pass}/${pass + fail} passed`);
if (fail) { console.error(`${fail} FAILED`); process.exit(1); }
