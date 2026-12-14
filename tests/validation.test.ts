import { describe, expect, it } from 'vitest';
import { validate } from '@/lib/validation';
import { createSampleProject, DEFAULT_SETTINGS } from '@/lib/sampleProject';
import { furnitureFromTemplate, makeAisle, makeDimension, makeDoor, makeRoom, makeWall, roomAt } from '@/lib/objects';
import { BUILT_IN_TEMPLATES } from '@/lib/library';
import type { Furniture, PlanObject, Room } from '@/types/plan';

const cub = BUILT_IN_TEMPLATES.find((t) => t.id === 'cub-4x4')!;
const S = DEFAULT_SETTINGS;
const box = (w: number, h: number) => makeRoom('Box', 'cubicle-area', [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }]);

describe('validation', () => {
  it('flags overlapping furniture', () => {
    const r = box(400, 400);
    const a = furnitureFromTemplate(cub, 100, 100);
    const b = furnitureFromTemplate(cub, 130, 100);
    const v = validate([r, a, b], S);
    expect(v.issues.some((i) => i.code === 'overlap')).toBe(true);
    expect(v.conflictIds.has(a.id)).toBe(true);
  });

  it('changing a cubicle from 4 ft to 5 ft wide updates its real footprint and re-validates', () => {
    const r = box(400, 400);
    const a = furnitureFromTemplate(cub, 100, 100);
    const b = furnitureFromTemplate(cub, 148, 100); // exactly touching at 4 ft
    expect(validate([r, a, b], S).issues.filter((i) => i.code === 'overlap')).toHaveLength(0);
    const wider: Furniture = { ...a, width: 60 };
    const v = validate([r, wider, b], S);
    expect(v.issues.some((i) => i.code === 'overlap')).toBe(true);
  });

  it('moving a cubicle into an aisle produces a clearance warning', () => {
    const r = box(144, 192);
    const front = furnitureFromTemplate(cub, 24, 96, 'Front', 270); // opening faces +x
    expect(validate([r, front], S).issues.filter((i) => i.code === 'access')).toHaveLength(0);
    // Facing cubicle pushed 24" into the 48" aisle.
    const facing = furnitureFromTemplate(cub, 96, 96, 'Facing', 90);
    const v = validate([r, front, facing], S);
    expect(v.issues.some((i) => i.code === 'access' && i.objectIds.includes(front.id))).toBe(true);
    // An explicit aisle zone is also protected.
    const aisle = makeAisle(72, 96, 192, 48, 90);
    const blocked = furnitureFromTemplate(cub, 72, 96);
    expect(validate([r, aisle, blocked], S).issues.some((i) => i.code === 'aisle-blocked')).toBe(true);
  });

  it('detects wall intersections, door swing obstructions and room-boundary crossings', () => {
    const r = box(200, 200);
    const wall = makeWall({ x: 100, y: 0 }, { x: 100, y: 200 });
    const door = makeDoor(0, 100, 0, 36, 1);
    const a = furnitureFromTemplate(cub, 100, 50);
    const b = furnitureFromTemplate(cub, 20, 120);
    const c = furnitureFromTemplate(cub, 190, 180);
    const v = validate([r, wall, door, a, b, c], S);
    const codes = v.issues.map((i) => i.code);
    expect(codes).toContain('wall');
    expect(codes).toContain('door-swing');
    expect(codes).toContain('out-of-room');
  });

  it('reports circulation: a workstation boxed in has no path to the door', () => {
    const r = box(144, 144);
    const ws = [
      makeWall({ x: 72, y: -3 }, { x: 144, y: -3 }),
      makeWall({ x: -3, y: 0 }, { x: -3, y: 144 }),
      makeWall({ x: 147, y: 0 }, { x: 147, y: 144 }),
      makeWall({ x: 0, y: 147 }, { x: 144, y: 147 }),
      makeWall({ x: 0, y: -3 }, { x: 36, y: -3 }), // door gap 36..72 on top
    ];
    const target = furnitureFromTemplate(cub, 120, 120, 'Corner', 0);
    target.access = 'front-chair';
    const blockers = [
      { ...furnitureFromTemplate(cub, 72, 120), access: 'none' as const, isWorkstation: false },
      { ...furnitureFromTemplate(cub, 120, 72), access: 'none' as const, isWorkstation: false },
      { ...furnitureFromTemplate(cub, 72, 72), access: 'none' as const, isWorkstation: false },
    ];
    const v = validate([r, ...ws, target, ...blockers] as PlanObject[], { ...S, chairClearance: 0 });
    expect(v.issues.some((i) => i.code === 'no-path' && i.objectIds.includes(target.id))).toBe(true);
  });

  it('label-only dimension overrides are flagged so the drawing cannot silently mislead', () => {
    const d = { ...makeDimension({ x: 0, y: 0 }, { x: 144, y: 0 }), labelOverride: "16'-0\"" };
    expect(validate([d], S).issues.some((i) => i.code === 'label-override')).toBe(true);
  });

  it('always carries the professional-review notice and flags uncalibrated backgrounds', () => {
    const v = validate([], S, { background: { calibrated: false } as never });
    expect(v.issues.some((i) => i.code === 'review')).toBe(true);
    expect(v.issues.some((i) => i.code === 'uncalibrated')).toBe(true);
  });

  it('roomAt picks the smallest containing room', () => {
    const big = box(500, 500);
    const small = { ...box(100, 100), id: 'small' } as Room;
    expect(roomAt([big, small], { x: 50, y: 50 })?.id).toBe('small');
  });

  it('sample cubicle areas match the shaded areas (Area A to IT / Storage and the walkway, Area B 12x22)', () => {
    const p = createSampleProject();
    const rooms = p.scenarios[0].objects.filter((o): o is Room => o.kind === 'room' && o.roomType === 'cubicle-area');
    const areas = rooms.map((r) => Math.round(Math.abs(r.points.reduce((a, q, i) => a + (q.x * r.points[(i + 1) % 4].y - r.points[(i + 1) % 4].x * q.y), 0) / 2) / 144));
    expect(areas.sort()).toEqual([219, 264]);
  });
});

describe('outlet markers', () => {
  it('an HVAC sensor on a wall is not a conflict', () => {
    const p = createSampleProject();
    const objs = p.scenarios[0].objects;
    const w = objs.find((o) => o.kind === 'wall');
    if (!w || w.kind !== 'wall') throw new Error('no wall');
    const sensor = furnitureFromTemplate(BUILT_IN_TEMPLATES.find((t) => t.id === 'hvac-sensor')!, (w.a.x + w.b.x) / 2, (w.a.y + w.b.y) / 2, 'HVAC sensor', 0);
    expect(sensor.type).toBe('sensor');
    expect(validate([...objs, sensor], p.settings).issues.filter((i) => i.objectIds.includes(sensor.id))).toEqual([]);
  });

  it('a new outlet on a wall is a red ring marker and not a conflict', () => {
    const t = BUILT_IN_TEMPLATES.find((x) => x.id === 'outlet-new')!;
    expect([t.type, t.color, t.category]).toEqual(['new-outlet', '#dc2626', 'Electrical']);
    const p = createSampleProject();
    const objs = p.scenarios[0].objects;
    const w = objs.find((o) => o.kind === 'wall');
    if (!w || w.kind !== 'wall') throw new Error('no wall');
    const o = furnitureFromTemplate(t, (w.a.x + w.b.x) / 2, (w.a.y + w.b.y) / 2, 'New outlet', 0);
    expect(validate([...objs, o], p.settings).issues.filter((i) => i.objectIds.includes(o.id))).toEqual([]);
  });

  it('HVAC sensors come in orange (existing) and red (new), and a new one on a wall is not a conflict', () => {
    const oldT = BUILT_IN_TEMPLATES.find((x) => x.id === 'hvac-sensor')!;
    const newT = BUILT_IN_TEMPLATES.find((x) => x.id === 'hvac-sensor-new')!;
    expect([oldT.label, oldT.color]).toEqual(['HVAC sensor (existing)', '#f97316']);
    expect([newT.label, newT.type, newT.color, newT.category]).toEqual(['HVAC sensor (new)', 'sensor', '#dc2626', 'Electrical']);
    const p = createSampleProject();
    const objs = p.scenarios[0].objects;
    const w = objs.find((o) => o.kind === 'wall');
    if (!w || w.kind !== 'wall') throw new Error('no wall');
    const s = furnitureFromTemplate(newT, (w.a.x + w.b.x) / 2, (w.a.y + w.b.y) / 2, 'New sensor', 0);
    expect(validate([...objs, s], p.settings).issues.filter((i) => i.objectIds.includes(s.id))).toEqual([]);
  });

  it('a ceiling light is a yellow marker and is not a conflict over a wall or furniture', () => {
    const t = BUILT_IN_TEMPLATES.find((x) => x.id === 'ceiling-light')!;
    expect([t.label, t.type, t.color, t.category]).toEqual(['Ceiling light', 'light', '#facc15', 'Electrical']);
    const p = createSampleProject();
    const objs = p.scenarios[0].objects;
    const w = objs.find((o) => o.kind === 'wall');
    const desk = objs.find((o) => o.kind === 'furniture');
    if (!w || w.kind !== 'wall' || !desk || desk.kind !== 'furniture') throw new Error('no wall or furniture');
    const onWall = furnitureFromTemplate(t, (w.a.x + w.b.x) / 2, (w.a.y + w.b.y) / 2, 'Light 1', 0);
    const overDesk = furnitureFromTemplate(t, desk.x, desk.y, 'Light 2', 0);
    const issues = validate([...objs, onWall, overDesk], p.settings).issues;
    expect(issues.filter((i) => i.objectIds.includes(onWall.id) || i.objectIds.includes(overDesk.id))).toEqual([]);
  });

  it('an existing outlet on a wall is not a conflict', () => {
    const p = createSampleProject();
    const objs = p.scenarios[0].objects;
    const w = objs.find((o) => o.kind === 'wall');
    if (!w || w.kind !== 'wall') throw new Error('no wall');
    const outlet = furnitureFromTemplate(BUILT_IN_TEMPLATES.find((t) => t.id === 'outlet')!, (w.a.x + w.b.x) / 2, (w.a.y + w.b.y) / 2, 'Outlet', 0);
    expect(validate([...objs, outlet], p.settings).issues.filter((i) => i.objectIds.includes(outlet.id))).toEqual([]);
  });
});
