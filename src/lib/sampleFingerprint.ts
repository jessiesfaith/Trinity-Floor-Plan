// Recognize an unedited copy of an older starter plan, so the app can swap it for the
// current one. A browser that opened the app before a starter-plan update keeps loading its
// saved copy; if that copy was never edited, the newer starter plan should win.
//
// The fingerprint ignores everything that differs between two fresh copies of the same plan
// (random object ids, timestamps, revision counters, which layout tab is open) and rounds
// numbers, so any real edit (moving, adding, renaming, recoloring...) changes it.

const DROP_KEYS = new Set(['id', 'groupId', 'createdAt', 'updatedAt', 'activeScenarioId', 'revision']);
/** Ids made by uid(): a short prefix, "_", 8 hex chars, then a base-36 counter. */
const UID = /^[a-z]{1,8}_[0-9a-f]{8}[0-9a-z]+$/;

function canon(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canon);
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1000) / 1000 + 0 : String(v);
  if (typeof v === 'string') return UID.test(v) ? '#id' : v;
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v).sort()) {
      if (DROP_KEYS.has(k)) continue;
      const x = (v as Record<string, unknown>)[k];
      if (x !== undefined) out[k] = canon(x);
    }
    return out;
  }
  return v;
}

/** Two independent 32-bit FNV-1a hashes, as 16 hex chars. */
function hash(s: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x5bd1e995) >>> 0;
    b = (b ^ (b >>> 15)) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

/** Fingerprint of a project as stored (pass the parsed JSON, before any normalizing). */
export function projectFingerprint(project: unknown): string {
  return hash(JSON.stringify(canon(project)));
}

/**
 * Fingerprint of the starter plan that createSampleProject() builds today. A test checks it; when
 * src/lib/sampleProject.ts changes, the test fails: move this value to the end of
 * PREVIOUS_SAMPLE_FINGERPRINTS and set this to the new value the test prints.
 */
export const CURRENT_SAMPLE_FINGERPRINT = '269db9597baa130a';

/** Fingerprints of the starter plan as shipped in earlier releases, oldest first. */
export const PREVIOUS_SAMPLE_FINGERPRINTS: readonly string[] = [
  '3cb0a4cff82eb3cd', // 1f97b44 – original import (Office 1 as traced)
  'a509a8f70868e086', // a4ad6ba – Office 1 13 x 15 right triangle
  '1086d5475280760b', // 9a19898 – even 47" aisle, IT / Storage door in the bottom wall
  '1c4b4f5d9affc616', // 459747e – Office 1 15 x 15, new Office 2 wall, Office 3 shallower
  'e56cc623b8083a0a', // 7132e54 – Office 4 flush with Office 3
  '01dc002cf9616bbb', // 14fdb95 – Area B 12 x 22, kitchenette walls, 5 ft walkway
  '1d2e94fb0f9d2ad8', // 873fd31 – split left wall beside Area B
  'c65a1df2a28b389b', // f7f915c – on-site measurements (Nov 2026 sketch)
  '284ab5badf7aa0eb', // 23e01b9 – inventory legend and address header
  '057be9bb03b25843', // 7faff23 – updated inventory list and header
  'e4978f1145f8d58c', // 0802fcd – one HVAC unit, phone booths, straight Office 2 wall
  '8e5e019f16e4e89e', // 15a4588 – door bay, wall runs, outside dimension lines, label tidy-up
  'a4122258a9e3af02', // a28f872 – Area A shaded to the top wall
  'ac7686412842548b', // 8f74396 – Office 1 15' x 12'
  '0df23959908a8ed5', // abcb45a – kitchen door wall moved to the corner
  '064f19a6cfe959ef', // 7172570 – Office 1 door wall 14'
  '6355b0b1bb2e36f9', // cd6e969 – long kitchen counter, no kitchen walls, exit door swings in
  '25ed1bbd761c5ef2', // fc707d5 – 5' kitchen counter from the left wall
  '375850d29158c9b0', // f6c3eac – one middle kitchen counter
  'cabc108a74f7cf68', // 0abad1a – Area A 12', 7' walkway, Office 1 flat top and 7' width
  '7506e3a3734fc611', // 5ebebe1 – Office 1 labelled 14' x 13'-6"
  'ece044740a8d2386', // c342873 – Office 1 labelled 18' and 4'
  '598facda3dbe41f0', // 8e0e17d – Area A 14' x 10', walkway 8'
  '43b13ef8feabd5b0', // fe2ce97 – Area A shaded to the walkway, labelled 14' x 10'
  '0421f2c402100854', // 4652aab – Office 1's slanted wall labelled 19'
  '50ffbb96fa812602', // 385065f – Area A 14' x 12' into the walkway, walkway 6'
];

/** True when a stored project (parsed JSON, as saved) is an unedited copy of an earlier starter plan. */
export function isOutdatedUneditedSample(stored: unknown): boolean {
  const f = projectFingerprint(stored);
  return f !== CURRENT_SAMPLE_FINGERPRINT && PREVIOUS_SAMPLE_FINGERPRINTS.includes(f);
}
