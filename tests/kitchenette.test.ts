import { describe, expect, it } from 'vitest';
import { createSampleProject } from '@/lib/sampleProject';
import { defaultKitchenette, kitchenetteOf, movePiece, parseKitchenette, piece, rowFit, updateKitchenette } from '@/lib/kitchenette';
import { parseProject, serializeProject } from '@/lib/persistence';

describe('Kitchenette wall', () => {
  it('starts with a plan that fits the 7\'-9¾" wall', () => {
    const k = defaultKitchenette();
    expect(k.wallWidth).toBe(93.75);
    for (const row of ['lower', 'upper'] as const) expect(rowFit(k, row).left).toBeGreaterThanOrEqual(0);
    expect(k.lower.map((x) => x.kind)).toEqual(['fridge', 'drawers', 'sink-base']);
    // The fridge opens on its right; a cabinet built around the small microwave (on its right) is centred over the sink.
    expect(k.lower[0].opens).toBe('right');
    // A shelf on the wall behind the sink, above the counter and below the wall cabinets.
    const shelf = k.lower.find((x) => x.kind === 'sink-base')!.shelf!;
    expect(shelf).toBeGreaterThan(36);
    expect(shelf).toBeLessThan(54);
    // The coffee maker's spot is on the counter over the drawer base.
    expect(k.lower.filter((x) => x.coffeeMaker).map((x) => x.kind)).toEqual(['drawers']);
    expect(k.upper.find((x) => x.kind === 'microwave-cabinet')!.place).toBe('right');
    expect(k.upper.find((x) => x.kind === 'microwave-cabinet')!.microwaveOpens).toBe('left');
    // The microwave's section sits over the sink, at its right end.
    const span = (row: 'lower' | 'upper', kind: string) => { let x = 0; for (const p of k[row]) { if (p.kind === kind) return [x, x + p.width]; x += p.width; } return [NaN, NaN]; };
    expect(span('upper', 'microwave-cabinet')[0]).toBeGreaterThanOrEqual(span('lower', 'sink-base')[0]);
    expect(span('upper', 'microwave-cabinet')[1]).toBeCloseTo(span('lower', 'sink-base')[1]);
    // 42" wall cabinets up to 8'-0"; the fridge cabinet reaches the same top.
    expect(k.upperTop).toBe(96);
    expect(k.upper.map((x) => x.height)).toEqual([27, 42, 42]);
    expect(k.upper.map((x) => x.kind)).toEqual(['upper-short', 'upper', 'microwave-cabinet']);
  });

  it('reports a row that is too long, and moves pieces along a row', () => {
    const k = { ...defaultKitchenette(), lower: [...defaultKitchenette().lower, piece('dishwasher')] };
    expect(rowFit(k, 'lower').left).toBeCloseTo(93.75 - 117.5);
    const moved = movePiece(k, 'lower', k.lower[0].id, 1);
    expect(moved.lower.map((x) => x.kind).slice(0, 2)).toEqual(['drawers', 'fridge']);
    expect(movePiece(k, 'lower', k.lower[0].id, -1)).toBe(k);
  });

  it('is saved with the plan', () => {
    const p = updateKitchenette(createSampleProject(), (k) => ({ ...k, wallWidth: 100, notes: 'Sink centred on the window', lower: [...k.lower, piece('dishwasher')] }));
    const back = parseProject(serializeProject(p));
    expect(kitchenetteOf(back)).toEqual(p.kitchenette);
    expect(parseProject(serializeProject(createSampleProject())).kitchenette).toBeUndefined();
  });

  it('moves the wall cabinets\' tops, keeping their bottoms', async () => {
    const { setUpperTop, upperTopOf } = await import('@/lib/kitchenette');
    const k = setUpperTop(defaultKitchenette(), 90);
    expect(upperTopOf(k)).toBe(90);
    expect(k.upper.map((x) => x.height)).toEqual([21, 36, 36]);
    expect(upperTopOf({ ...k, upperTop: undefined })).toBe(84);
  });

  it('drops pieces it cannot read', () => {
    const k = parseKitchenette({ wallWidth: 90, lower: [{ id: 'a', kind: 'base', width: 24 }, { id: 'b', kind: 'spaceship', width: 3 }, { id: 'c', kind: 'upper', width: 30 }] })!;
    expect(k.lower.map((x) => x.id)).toEqual(['a']);
    expect(k.lower[0].height).toBe(36);
    expect(k.upper).toEqual([]);
  });
});
