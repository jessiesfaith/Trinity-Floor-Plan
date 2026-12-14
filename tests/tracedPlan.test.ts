import { describe, expect, it } from 'vitest';
import { createSampleProject, withGenerated } from '@/lib/sampleProject';
import { validate } from '@/lib/validation';
import { roomArea } from '@/lib/objects';
import { bbox, doorSwingPolygon } from '@/lib/geometry';
import type { Room } from '@/types/plan';

const p = createSampleProject();
const objs = p.scenarios[0].objects;
const room = (name: string) => objs.find((o): o is Room => o.kind === 'room' && o.name === name)!;

describe('traced Trinity plan (Floor_Plan.pdf)', () => {
  it('has the conference room and Offices 1–4, all contractor-fixed and locked', () => {
    for (const n of ['Conference Room', 'Office 1', 'Office 2', 'Office 3', 'Office 4']) {
      const r = room(n);
      expect(r, n).toBeTruthy();
      expect(r.fixed).toBe('Contractor-fixed');
      expect(r.locked).toBe(true);
    }
    const fixedWalls = objs.filter((o) => o.kind === 'wall' && o.fixed);
    expect(fixedWalls.length).toBeGreaterThan(5);
    expect(fixedWalls.every((w) => w.locked)).toBe(true);
  });

  it('conference room is 24 x 14 ft clear, as marked', () => {
    const b = bbox(room('Conference Room').points);
    expect(b.width / 12).toBeCloseTo(24, 2);
    expect(b.height / 12).toBeCloseTo(14, 2);
  });

  it('Office 1 has its door wall (13 ft measured + 2 ft pushed out) up to the main entry, a flat top wall, and is 7 ft wide across the middle', () => {
    const r = room('Office 1');
    const pts = r.points.map((q) => ({ x: q.x / 12, y: q.y / 12 }));
    expect(pts).toHaveLength(4);
    const b = bbox(pts);
    // Door wall: 15' from the bottom wall to where the old angled corner was, plus about 5" more now
    // that the top is the flat wall on the entry wall's line.
    expect(b.height).toBeGreaterThan(15.4);
    expect(b.height).toBeLessThan(15.5);
    expect(pts.some((q) => Math.abs(q.x - b.minX) < 1e-6 && Math.abs(q.y - b.maxY) < 1e-6)).toBe(true); // right angle
    // Flat top: two corners level at the top, the right one out from the door wall.
    const top = pts.filter((q) => Math.abs(q.y - b.minY) < 1e-6);
    expect(top).toHaveLength(2);
    expect(Math.max(...top.map((q) => q.x)) - b.minX).toBeGreaterThan(1);
    // 7'-0" clear across the middle, with a dimension line showing it.
    const midY = (b.minY + b.maxY) / 2;
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const c = pts[(i + 1) % pts.length];
      if ((a.y - midY) * (c.y - midY) < 0) xs.push(a.x + ((c.x - a.x) * (midY - a.y)) / (c.y - a.y));
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(7, 2);
    const dim = objs.find((o) => o.kind === 'dimension' && o.name === "Office 1 width (7')");
    expect(dim && dim.kind === 'dimension' && Math.hypot(dim.b.x - dim.a.x, dim.b.y - dim.a.y) / 12).toBeCloseTo(7, 2);
    expect(objs.some((o) => o.kind === 'wall' && o.lengthLabel === "19'-0\"")).toBe(true); // slanted wall, as measured
    expect(objs.some((o) => o.kind === 'door' && o.name === 'Office 1 door')).toBe(true);
  });

  it('matches the on-site measurements along the window wall, left wall and top wall', () => {
    const w = (n: string) => bbox(room(n).points).width / 12;
    const h = (n: string) => bbox(room(n).points).height / 12;
    expect(w('Area B')).toBeCloseTo(12, 2);
    expect(w('Office 4')).toBeCloseTo(12, 2);
    expect(w('Office 3')).toBeCloseTo(12, 2);
    expect(h('Office 4')).toBeCloseTo(12, 2);
    expect(h('Office 3')).toBeCloseTo(12, 2);
    // Office 2: 17 ft along the window wall (its bottom edge).
    const o2 = room('Office 2').points.map((q) => ({ x: q.x / 12, y: q.y / 12 }));
    const bottom = Math.max(...o2.map((q) => q.y));
    const onWindow = o2.filter((q) => Math.abs(q.y - bottom) < 1e-6).map((q) => q.x);
    expect(Math.max(...onWindow) - Math.min(...onWindow)).toBeCloseTo(17, 2);
    // Kitchen: a rectangle 11'-8" deep along the left wall; its door wall runs straight down from the
    // corner at the end of its top wall (moved left from the measured 10'-3" width, Nov 2026).
    expect(room('Kitchen').points).toHaveLength(4);
    expect(w('Kitchen')).toBeGreaterThan(7.9);
    expect(w('Kitchen')).toBeLessThan(8.3);
    expect(h('Kitchen')).toBeCloseTo(11 + 8 / 12, 2);
    // IT / Storage: 8'-6" along the top wall x 12' deep.
    expect(w('IT / Storage')).toBeCloseTo(8.5, 2);
    expect(h('IT / Storage')).toBeCloseTo(12, 2);
  });

  it("Area A is shaded to IT / Storage and down to the walkway, labelled 14' x 12'; Area B is 12 x 22", () => {
    const a = bbox(room('Area A').points);
    expect(a.width / 12).toBeCloseTo(16, 2); // to the IT / Storage wall
    const walk = objs.find((o) => o.kind === 'aisle' && o.name === "Walkway (6')");
    if (!walk || walk.kind !== 'aisle') throw new Error('no walkway');
    expect(a.maxY).toBeCloseTo(walk.y - walk.depth / 2, 3); // meets the walkway
    const label = (n: string) => objs.find((o) => o.kind === 'dimension' && o.name === n);
    expect(label("Area A length (14')")).toMatchObject({ measuredLabel: "14'-0\"" });
    expect(label("Area A width (12')")).toMatchObject({ measuredLabel: "12'-0\"" });
    expect(roomArea(room('Area B')) / 144).toBeCloseTo(264, 1);
  });

  it('has a 6 ft walkway from the conference room toward Area A, and an open kitchenette with one long counter', () => {
    const conf = bbox(room('Conference Room').points);
    const confTopFace = conf.minY - 5; // the conference room's clear top edge, minus its 5" wall
    const walk = objs.find((o) => o.kind === 'aisle' && o.name === "Walkway (6')");
    if (!walk || walk.kind !== 'aisle') throw new Error('no walkway');
    expect(walk.depth / 12).toBeCloseTo(6, 2);
    expect((confTopFace - (walk.y + walk.depth / 2)) / 12).toBeCloseTo(0, 2); // starts at the conference room
    expect(objs.some((o) => o.kind === 'aisle' && o.name === "Walkway (5')")).toBe(false);
    // Area B runs up to the kitchenette wall: its top edge is the wall's 5" away from the kitchen floor.
    const b = bbox(room('Area B').points);
    const k = bbox(room('Kitchen').points);
    expect((b.minY - k.maxY) / 12).toBeCloseTo(5 / 12, 2);
    // The kitchenette has no walls or door of its own for now, and one long counter on its top wall.
    expect(objs.some((o) => o.kind === 'door' && o.name === 'Kitchen door')).toBe(false);
    const inKitchen = (x: number, y: number) => x > k.minX - 6 && x < k.maxX + 6 && y > k.minY - 6 && y < k.maxY + 6;
    expect(objs.some((o) => o.kind === 'wall' && o.wallType === 'interior' && inKitchen(o.a.x, o.a.y) && inKitchen(o.b.x, o.b.y))).toBe(false);
    const counter = objs.find((o) => o.kind === 'furniture' && o.name === 'Kitchen counter');
    // It runs from 2'-7" in from the left wall to the kitchen's right edge.
    if (!counter || counter.kind !== 'furniture') throw new Error('no counter');
    expect(counter.x + counter.width / 2).toBeCloseTo(k.maxX, 2);
    expect((counter.x - counter.width / 2 - k.minX) / 12).toBeCloseTo(2.9 - 4 / 12, 2);
    expect(objs.some((o) => o.kind === 'furniture' && o.name === 'Kitchen counter (sink)')).toBe(false);
    expect(objs.some((o) => o.kind === 'furniture' && (o.name === 'Sink' || o.name === 'Refrigerator'))).toBe(false);
    // The corridor suite door swings in, into the suite (below its wall, toward the window wall).
    const sd = objs.find((o) => o.kind === 'door' && o.name === 'Suite door (corridor)');
    if (!sd || sd.kind !== 'door') throw new Error('no suite door');
    const swingPts = doorSwingPolygon({ x: sd.x, y: sd.y }, sd.rotation, sd.width, sd.swing);
    expect(swingPts.reduce((t, q) => t + q.y, 0) / swingPts.length).toBeGreaterThan(sd.y); // world y grows toward the window wall
  });

  it("has three 2'-6\" x 2'-0\" columns on the window wall, in Area B (around the HVAC), the conference room and Office 3", () => {
    const cols = objs.filter((o) => o.kind === 'furniture' && o.type === 'column');
    expect(cols.map((c) => c.name).sort()).toEqual(['Column (Area B)', 'Column (Conference Room)', 'Column (Office 3)']);
    for (const c of cols) if (c.kind === 'furniture') expect([c.width, c.depth]).toEqual([30, 24]);
    const inRoom = (c: (typeof cols)[number], n: string) => {
      const r = bbox(room(n).points);
      return c.kind === 'furniture' && c.x > r.minX && c.x < r.maxX && c.y > r.minY && c.y < r.maxY;
    };
    expect(inRoom(cols.find((c) => c.name === 'Column (Area B)')!, 'Area B')).toBe(true);
    expect(inRoom(cols.find((c) => c.name === 'Column (Conference Room)')!, 'Conference Room')).toBe(true);
    expect(inRoom(cols.find((c) => c.name === 'Column (Office 3)')!, 'Office 3')).toBe(true);
    const hvac = objs.find((o) => o.kind === 'furniture' && o.name === 'Dedicated tenant HVAC');
    const ab = cols.find((c) => c.name === 'Column (Area B)');
    expect(hvac && ab && hvac.kind === 'furniture' && ab.kind === 'furniture' && Math.abs(hvac.x - ab.x) < 1 && Math.abs(hvac.y - ab.y) < 1).toBe(true);
  });

  it('starter layouts are the plan as drawn: no generated workstations, no conflicts', () => {
    for (const s of p.scenarios) {
      expect(s.objects.some((o) => o.kind === 'furniture' && o.isWorkstation)).toBe(false);
      expect(validate(s.objects, p.settings).errorCount).toBe(0);
    }
  });

  it('generator works against the traced walls and doors (regression: exact-fit rounding)', () => {
    const g = withGenerated(objs, 'density', 99);
    const v = validate(g, p.settings);
    expect(v.errorCount).toBe(0);
    const ws = g.filter((o) => o.kind === 'furniture' && o.isWorkstation);
    expect(ws.filter((o) => o.name.startsWith('Cubicle A')).length).toBe(8); // Area A is 14' x 12'
    expect(ws.filter((o) => o.name.startsWith('Cubicle B')).length).toBeGreaterThan(0);
  });
});

describe('library', () => {
  it('has a refrigerator (33½" x 30") to add to the kitchen later', async () => {
    const { BUILT_IN_TEMPLATES } = await import('@/lib/library');
    const f = BUILT_IN_TEMPLATES.find((t) => t.id === 'fridge');
    expect(f && [f.label, f.width, f.depth]).toEqual(['Refrigerator', 33.5, 30]);
  });
});

describe('Update floor plan and the kitchen counter', () => {
  it('leaves one kitchen counter, dropping the old 5\' sink counter', async () => {
    const { updateFloorPlan } = await import('@/lib/updateFloorPlan');
    const { furnitureFromTemplate } = await import('@/lib/objects');
    const { BUILT_IN_TEMPLATES } = await import('@/lib/library');
    const p = createSampleProject();
    const old = { ...furnitureFromTemplate(BUILT_IN_TEMPLATES.find((t) => t.id === 'storage-cab')!, 34, -17, 'Kitchen counter (sink)', 0), width: 60 };
    const withOld = { ...p, scenarios: p.scenarios.map((s, i) => (i === 0 ? { ...s, objects: [...s.objects, old] } : s)) };
    const objs = updateFloorPlan(withOld).project.scenarios[0].objects;
    expect(objs.filter((o) => o.kind === 'furniture' && /^Kitchen counter/.test(o.name)).map((o) => o.name)).toEqual(['Kitchen counter']);
  });
});
