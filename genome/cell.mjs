// cell.mjs — konomi-ablate's three answers for the birth check (seed.json, genome/).
//
// judge  a claimed set of deletable clauses is verified when konomi-ablate's own plan() and analyse(), at their
//        defaults (exact sign test at 0.05, 20 items minimum, safety and grounding protected), certify exactly that
//        set from the same scores. Unverified when they certify a different set. Refused when the input is out of
//        lane or the claim is not a list of clause indices. The birth check's bad case is the trap this repository
//        exists to catch: two clauses each removable alone, a joint run that broke, and the pair claimed deletable.
// lane   a prompt text of two or more clauses, and results holding a baseline run, where every run is a non-empty list
//        of per-item scores (a number, or a seven-place vector). A prompt with no eval scores is out of lane and goes
//        to Kar.
import { plan, analyse, AXES } from '../ablate.mjs';
import { segment } from '../segment.mjs';

const isScore = (s) => Number.isFinite(s) || (Array.isArray(s) && s.length === AXES.length && s.every(Number.isFinite));
export const isRun = (r) => Array.isArray(r) && r.length > 0 && r.every(isScore);

// certified(input) → the clause indices the kernel certifies for deletion together
export const certified = (input) => analyse(plan(input.prompt), input.results).certified;

export async function judge(input) {
  if (!(await inLane(input)) || !(Array.isArray(input.claim) && input.claim.every(Number.isInteger))) return 'refused';
  return JSON.stringify(certified(input)) === JSON.stringify([...new Set(input.claim)].sort((a, b) => a - b)) ? 'verified' : 'unverified';
}

export async function inLane(input) {
  return typeof input?.prompt === 'string' && segment(input.prompt).length > 1
    && isRun(input.results?.baseline) && Object.values(input.results).every(isRun);
}

// health: konomi-ablate is a library and a page; from inside the repository it cannot see who ablates prompts with it
// or when it last stopped an unsafe batch deletion, so it says so
export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
