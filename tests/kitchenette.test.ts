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
    const at = (row: 'lower' | 'upper', kind: string) => { let x = 0; for (const p of k[row]) { if (p.kind === kind) return x + p.width / 2; x += p.width; } return NaN; };
    expect(at('upper', 'microwave-cabinet')).toBeCloseTo(at('lower', 'sink-base'));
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

  it('drops pieces it cannot read', () => {
    const k = parseKitchenette({ wallWidth: 90, lower: [{ id: 'a', kind: 'base', width: 24 }, { id: 'b', kind: 'spaceship', width: 3 }, { id: 'c', kind: 'upper', width: 30 }] })!;
    expect(k.lower.map((x) => x.id)).toEqual(['a']);
    expect(k.lower[0].height).toBe(36);
    expect(k.upper).toEqual([]);
  });
});
