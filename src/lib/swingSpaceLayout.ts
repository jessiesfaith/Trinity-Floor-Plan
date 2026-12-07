// The "Swing space" tab: the temporary space the cubicles go into, drawn from a hand sketch with
// measured wall lengths. It is its own layout (not the Trinity suite): the other tabs leave it
// alone, and "Update floor plan" only redraws its walls, room and doors when this drawing has
// changed (SWING_SPACE_VERSION), keeping the cubicles and anything else added to it.

import type { PlanObject, Project, Pt, Scenario } from '@/types/plan';
import { makeDimension, makeDoor, makeLabel, makeRoom, makeWall, uid } from './objects';
import { perp } from './geometry';
import { insetByWalls } from './sampleProject';

export const SWING_SPACE_PURPOSE = 'swing-space' as const;
export const isSwingSpaceLayout = (s: Scenario) => s.purpose === SWING_SPACE_PURPOSE;
export const swingSpaceLayoutOf = (p: Project) => p.scenarios.find(isSwingSpaceLayout);

/** Bump when the drawing below changes, so saved Swing space tabs get redrawn by Update floor plan. */
export const SWING_SPACE_VERSION = 2;

const SKETCH = 'From the hand sketch of the swing space (measured wall lengths).';
const P = (x: number, y: number): Pt => ({ x: x * 12, y: y * 12 }); // feet -> plan inches
const ft = (f: number, i = 0) => f + i / 12;

/**
 * The swing space, in feet from the sketch: x to the right, y down, 0,0 at the top-left corner.
 * The sketch writes feet-and-inches with a dot (7.4' = 7'4"). Walls, as the sketch's notes name
 * them standing in the doorway:
 * - top (the right-hand wall): a short wall in the corner, a 7'4" window, then the 8'4" kitchen wall
 * - left (the back wall, onto the conference room): 12'9" up from the bottom corner, then a door
 * - bottom (the left-hand wall): 18'9"
 * - right (the door wall): 7'4" at the top, a pair of doors, 4'7" at the bottom
 * The sketch is not to scale, so the room's depth is the right wall's pieces added up, taking the
 * pair of doors as 3' each.
 */
export function swingSpaceObjects(): PlanObject[] {
  const W = ft(18, 9); // bottom wall
  const WIN = ft(7, 4);
  const KIT = ft(8, 4);
  const CORNER = W - WIN - KIT; // the top-left corner wall: 3'1"
  const TOP_R = ft(7, 4); // right wall above the doors
  const BOT_R = ft(4, 7); // right wall below the doors
  const DOORS = 6; // a pair of 3' doors
  const H = TOP_R + DOORS + BOT_R; // 17'11"
  const BACK = ft(12, 9); // back wall, from the bottom corner up to its door
  const BACK_DOOR = 3;

  const window = { ...makeWall(P(CORNER, 0), P(CORNER + WIN, 0), 'exterior'), name: 'Window', color: '#4ea8de', lengthLabel: "7'-4\" window" };
  const wallList = [
    { ...makeWall(P(0, 0), P(CORNER, 0), 'exterior'), name: 'Corner wall' },
    window,
    { ...makeWall(P(CORNER + WIN, 0), P(W, 0), 'interior'), name: 'Kitchen wall', lengthLabel: "8'-4\" kitchen wall" },
    { ...makeWall(P(W, 0), P(W, TOP_R), 'interior'), name: 'Right of door', lengthLabel: "7'-4\"" },
    { ...makeWall(P(W, TOP_R + DOORS), P(W, H), 'interior'), name: 'Left of door', lengthLabel: "4'-7\"" },
    { ...makeWall(P(W, H), P(0, H), 'interior'), name: 'Left wall', lengthLabel: "18'-9\"" },
    { ...makeWall(P(0, H), P(0, H - BACK), 'interior'), name: 'Back wall', lengthLabel: "12'-9\"" },
    { ...makeWall(P(0, H - BACK - BACK_DOOR), P(0, 0), 'interior'), name: 'Back wall (above door)' },
  ];

  const objs: PlanObject[] = [
    makeRoom('Swing space', 'cubicle-area', insetByWalls([P(0, 0), P(W, 0), P(W, H), P(0, H)], wallList), '#e3f4f3', {
      notes: `${SKETCH} 18'9" wide; about 17'11" deep (the sketch gives no overall depth).`,
    }),
    ...wallList,
  ];

  /** A door of `width` feet hinged at `at` (feet) in a wall running along `dir`, swinging toward `into`. */
  const door = (at: [number, number], dir: Pt, into: [number, number], name: string, width = 3) => {
    const hinge = P(...at);
    const to = P(...into);
    const side = perp(dir);
    const swing: 1 | -1 = side.x * (to.x - hinge.x) + side.y * (to.y - hinge.y) > 0 ? 1 : -1;
    return makeDoor(hinge.x, hinge.y, (Math.atan2(dir.y, dir.x) * 180) / Math.PI, width * 12, swing, name);
  };
  const D = { x: 0, y: 1 };
  const U = { x: 0, y: -1 };
  objs.push(
    // The pair of doors in the right wall, swinging into the room.
    door([W, TOP_R], D, [W - 2, TOP_R + 1.5], 'Door (upper leaf)'),
    door([W, TOP_R + DOORS], U, [W - 2, TOP_R + DOORS - 1.5], 'Door (lower leaf)'),
    // The back wall's door to the conference room, swinging out of the room.
    door([0, H - BACK], U, [-2, H - BACK - 1.5], 'Conference room door', BACK_DOOR),
  );

  // Outlets as the sketch's notes count them (it does not say where along each wall).
  const label = (x: number, y: number, text: string, color = '#0f766e') => {
    const at = P(x, y);
    const l = makeLabel(at.x, at.y, text);
    return { ...l, style: { ...l.style, fontSize: 6, color } };
  };
  objs.push(
    label(W / 2, H - 1.2, '2 outlets on this wall'),
    label(1.6, H - BACK / 2, '1 outlet'),
    label(W - 1.6, TOP_R / 2, '1 outlet'),
    label(-5, H - BACK - BACK_DOOR / 2, 'Conference room', '#475569'),
  );

  // Every measurement on the sketch, as a dimension line outside its wall with the sketch's name
  // for that wall. Offsets are in inches; negative is above a left-to-right line or right of a
  // top-to-bottom one.
  const dim = (a: [number, number], b: [number, number], text: string, offset: number) => ({
    ...makeDimension(P(...a), P(...b), offset),
    name: text,
    measuredLabel: text,
    notes: SKETCH,
  });
  objs.push(
    dim([CORNER, 0], [CORNER + WIN, 0], "7'-4\" window", -20),
    dim([CORNER + WIN, 0], [W, 0], "8'-4\" kitchen wall", -20),
    dim([W, 0], [W, TOP_R], "7'-4\" right of door", -20),
    dim([W, TOP_R + DOORS], [W, H], "4'-7\" left of door", -20),
    dim([0, H], [W, H], "18'-9\" left wall", 20),
    dim([0, H - BACK], [0, H], "12'-9\" back wall (conference room)", 20),
  );

  const note = label(W / 2, H + 3.5, 'Swing space: from the hand sketch (wall lengths as measured; not to scale).', '#b45309');
  objs.push({ ...note, style: { ...note.style, fontSize: 7 } });
  return objs;
}

function swingSpaceLayout(): Scenario {
  const now = new Date().toISOString();
  return {
    id: uid('s'),
    name: 'Swing space',
    description: 'The temporary swing space for the cubicles (from the hand sketch).',
    objects: swingSpaceObjects(),
    purpose: SWING_SPACE_PURPOSE,
    layoutVersion: SWING_SPACE_VERSION,
    revision: 1,
    createdAt: now,
    updatedAt: now,
  };
}

/** Open the Swing space tab, making its layout the first time (and redrawing a saved one from an older sketch). */
export function openSwingSpace(p: Project): Project {
  const s = swingSpaceLayoutOf(p);
  if (s) {
    const fresh = refreshSwingSpace(s);
    return { ...p, scenarios: fresh === s ? p.scenarios : p.scenarios.map((x) => (x.id === s.id ? fresh : x)), activeScenarioId: s.id };
  }
  const fresh = swingSpaceLayout();
  return { ...p, scenarios: [...p.scenarios, fresh], activeScenarioId: fresh.id };
}

/** A saved Swing space tab drawn from an earlier version of the sketch. */
export const swingSpaceIsOutdated = (s: Scenario) => isSwingSpaceLayout(s) && (s.layoutVersion ?? 1) < SWING_SPACE_VERSION;

const isStructure = (o: PlanObject) => o.kind === 'wall' || o.kind === 'room' || o.kind === 'door';
const keyOf = (o: PlanObject) => `${o.kind}:${o.name}`;

/** Redraw an outdated Swing space tab, keeping everything added to it (cubicles, furniture, labels). */
export function refreshSwingSpace(s: Scenario): Scenario {
  if (!swingSpaceIsOutdated(s)) return s;
  const fresh = swingSpaceObjects();
  const drawn = new Set(fresh.filter((o) => !isStructure(o)).map(keyOf));
  const kept = s.objects.filter((o) => !isStructure(o) && !drawn.has(keyOf(o)));
  return { ...s, objects: [...fresh, ...kept], layoutVersion: SWING_SPACE_VERSION, revision: s.revision + 1, updatedAt: new Date().toISOString() };
}
