// The Kitchenette wall view: the sink wall seen straight on, for planning its cabinets. Two rows run
// left to right along the wall: the lower row (base cabinets, sink base, dishwasher, refrigerator,
// open space) standing on the floor, and the upper row (wall cabinets, open space) hung below a
// common top line. Sizes are in inches. It is saved with the project (Project.kitchenette).

import type { CabinetKind, CabinetPiece, Kitchenette, Project } from '@/types/plan';
import { uid } from './objects';

/** Standard heights (inches). */
export const COUNTER_HEIGHT = 36; // floor to countertop (34½" cabinet + 1½" top)
export const TOE_KICK = 4;
export const UPPER_TOP = 84; // top of the wall cabinets in plans saved before it could change (7')
/** The starting plan's wall cabinets: 42" tall, from 4'-6" up to 8'-0". */
export const TALL_UPPER_TOP = 96;
export const BACKSPLASH_GAP = 18; // countertop to the bottom of standard wall cabinets
/** Height of the shelf on the wall behind the sink: halfway from the countertop to the wall cabinets (3'-9"). */
export const SINK_SHELF = COUNTER_HEIGHT + BACKSPLASH_GAP / 2;

export const KIND_INFO: Record<CabinetKind, { label: string; row: 'lower' | 'upper'; width: number; height: number }> = {
  'sink-base': { label: 'Sink base', row: 'lower', width: 36, height: COUNTER_HEIGHT },
  base: { label: 'Base cabinet', row: 'lower', width: 24, height: COUNTER_HEIGHT },
  drawers: { label: 'Drawer base', row: 'lower', width: 18, height: COUNTER_HEIGHT },
  dishwasher: { label: 'Dishwasher', row: 'lower', width: 24, height: COUNTER_HEIGHT },
  fridge: { label: 'Refrigerator', row: 'lower', width: 33.5, height: 67 },
  tall: { label: 'Tall pantry', row: 'lower', width: 18, height: UPPER_TOP },
  'open-lower': { label: 'Open space', row: 'lower', width: 12, height: 0 },
  upper: { label: 'Wall cabinet', row: 'upper', width: 30, height: TALL_UPPER_TOP - COUNTER_HEIGHT - BACKSPLASH_GAP },
  // Over the refrigerator: from 2" above the fridge (67" tall) up to the wall cabinets' tops.
  'upper-short': { label: 'Fridge cabinet', row: 'upper', width: 33, height: TALL_UPPER_TOP - 69 },
  // A small countertop-size microwave on the wall, its bottom level with the wall cabinets' bottoms.
  microwave: { label: 'Microwave (small)', row: 'upper', width: 20, height: 12 },
  // A wall cabinet built around the small microwave: the microwave in a cubby at the bottom,
  // narrow doors either side of it and doors across the top.
  'microwave-cabinet': { label: 'Microwave cabinet', row: 'upper', width: 36, height: TALL_UPPER_TOP - COUNTER_HEIGHT - BACKSPLASH_GAP },
  'open-upper': { label: 'Open wall', row: 'upper', width: 12, height: 0 },
};

export const LOWER_KINDS = (Object.keys(KIND_INFO) as CabinetKind[]).filter((k) => KIND_INFO[k].row === 'lower');
export const UPPER_KINDS = (Object.keys(KIND_INFO) as CabinetKind[]).filter((k) => KIND_INFO[k].row === 'upper');

/** The small microwave's size (inches), as drawn in a microwave cabinet. */
export const MICROWAVE = { width: 20, height: 12 };

export const piece = (kind: CabinetKind, width = KIND_INFO[kind].width, height = KIND_INFO[kind].height): CabinetPiece => ({ id: uid('k'), kind, width, height });

/**
 * A starting plan for the suite's kitchenette: its 7'-9¾" top wall (from the floor plan), with the
 * office's 33½" refrigerator on the left (opening on its right), a 24" drawer base, and the 36" sink
 * base on the right; above them a cabinet over the fridge, a 24" wall cabinet, and a 36" microwave
 * cabinet over the sink (the small microwave in a cubby on its right, a full-height door beside it and one door above it),
 * a shelf on the wall behind the sink, halfway up to the wall cabinets, and the coffee maker's spot on the counter
 * over the drawer base.
 * The ceiling height is a guess (9') until it is measured.
 */
export function defaultKitchenette(): Kitchenette {
  return {
    wallWidth: 93.75,
    ceiling: 108,
    lower: [{ ...piece('fridge'), opens: 'right' }, { ...piece('drawers', 24), coffeeMaker: true }, { ...piece('sink-base'), shelf: SINK_SHELF }],
    upperTop: TALL_UPPER_TOP,
    // A 39¼" wall cabinet with a pair of doors, then the microwave with one door above it, over the sink.
    upper: [piece('upper-short', 33.5), piece('upper', 39.25), { ...piece('microwave-cabinet', 20.75), place: 'right', microwaveOpens: 'left' }],
    notes: '',
  };
}

/** Height of the wall cabinets' tops off the floor. */
export const upperTopOf = (k: Kitchenette) => k.upperTop ?? UPPER_TOP;

/** Move the wall cabinets' tops, keeping their bottoms where they are (the microwave keeps its size). */
export function setUpperTop(k: Kitchenette, top: number): Kitchenette {
  const d = top - upperTopOf(k);
  return { ...k, upperTop: top, upper: k.upper.map((x) => (x.kind === 'microwave' ? x : { ...x, height: Math.max(1, x.height + d) })) };
}

export const kitchenetteOf = (p: Project): Kitchenette => p.kitchenette ?? defaultKitchenette();

/** Total width of a row and how much of the wall is left (negative when the row is too long). */
export function rowFit(k: Kitchenette, row: 'lower' | 'upper') {
  const used = k[row].reduce((s, x) => s + x.width, 0);
  return { used, left: k.wallWidth - used };
}

/** Change the project's kitchenette plan. */
export function updateKitchenette(p: Project, fn: (k: Kitchenette) => Kitchenette): Project {
  return { ...p, kitchenette: fn(structuredClone(kitchenetteOf(p))) };
}

/** Move a piece one place left (-1) or right (+1) along its row. */
export function movePiece(k: Kitchenette, row: 'lower' | 'upper', id: string, by: -1 | 1): Kitchenette {
  const list = [...k[row]];
  const i = list.findIndex((x) => x.id === id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= list.length) return k;
  [list[i], list[j]] = [list[j], list[i]];
  return { ...k, [row]: list };
}

const KINDS = new Set(Object.keys(KIND_INFO));
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);

/** A saved kitchenette plan, checked (anything unreadable is dropped). */
export function parseKitchenette(raw: unknown): Kitchenette | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<Kitchenette>;
  const row = (list: unknown, want: 'lower' | 'upper'): CabinetPiece[] =>
    Array.isArray(list)
      ? list
          .filter((x): x is CabinetPiece => !!x && typeof x.id === 'string' && KINDS.has(x.kind) && KIND_INFO[x.kind as CabinetKind].row === want)
          .map((x) => ({ id: x.id, kind: x.kind, width: num(x.width, KIND_INFO[x.kind].width), height: num(x.height, KIND_INFO[x.kind].height), ...(x.label ? { label: String(x.label) } : {}), ...(x.opens === 'left' || x.opens === 'right' ? { opens: x.opens } : {}), ...(x.place === 'left' || x.place === 'center' || x.place === 'right' ? { place: x.place } : {}), ...(x.microwaveOpens === 'left' || x.microwaveOpens === 'right' ? { microwaveOpens: x.microwaveOpens } : {}), ...(typeof x.shelf === 'number' && Number.isFinite(x.shelf) ? { shelf: x.shelf } : {}), ...(x.coffeeMaker === true ? { coffeeMaker: true } : {}) }))
      : [];
  const d = defaultKitchenette();
  return { wallWidth: num(r.wallWidth, d.wallWidth), ceiling: num(r.ceiling, d.ceiling), ...(typeof r.upperTop === 'number' && r.upperTop > 0 ? { upperTop: r.upperTop } : {}), lower: row(r.lower, 'lower'), upper: row(r.upper, 'upper'), notes: typeof r.notes === 'string' ? r.notes : '' };
}
