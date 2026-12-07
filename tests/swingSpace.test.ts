import { describe, expect, it } from 'vitest';
import { createSampleProject } from '@/lib/sampleProject';
import { isSwingSpaceLayout, openSwingSpace, swingSpaceLayoutOf } from '@/lib/swingSpaceLayout';
import { floorPlanIsOutdated, updateFloorPlan } from '@/lib/updateFloorPlan';
import { openFloorPlan } from '@/lib/wallsLayout';
import { parseProject, serializeProject } from '@/lib/persistence';

describe('Swing space tab', () => {
  it('makes the swing space layout once, with its doors and measured walls', () => {
    const p = openSwingSpace(createSampleProject());
    const s = swingSpaceLayoutOf(p)!;
    expect(p.activeScenarioId).toBe(s.id);
    expect(openSwingSpace(openFloorPlan(p)).scenarios.filter(isSwingSpaceLayout)).toHaveLength(1);
    expect(s.objects.filter((o) => o.kind === 'room').map((r) => r.name)).toEqual(['Swing space']);
    expect(s.objects.filter((o) => o.kind === 'door')).toHaveLength(3);
    const labels = s.objects.flatMap((o) => (o.kind === 'wall' && o.lengthLabel ? [o.lengthLabel] : []));
    for (const l of ["18'-9\"", "12'-9\"", "7'-4\"", "4'-7\"", "7'-4\" window", "8'-4\" kitchen wall"]) expect(labels).toContain(l);
  });

  it('shows every measurement from the sketch as a dimension line', () => {
    const s = swingSpaceLayoutOf(openSwingSpace(createSampleProject()))!;
    const dims = s.objects.flatMap((o) => (o.kind === 'dimension' ? [o.measuredLabel] : []));
    expect(dims.sort()).toEqual(["12'-9\" back wall (conference room)", "18'-9\" left wall", "4'-7\" left of door", "7'-4\" right of door", "7'-4\" window", "8'-4\" kitchen wall"]);
  });

  it('redraws a saved tab from an older sketch when opened, keeping what was added', () => {
    const p = openSwingSpace(createSampleProject());
    const s = swingSpaceLayoutOf(p)!;
    const note = { ...s.objects.find((o) => o.kind === 'label')!, id: 'mine', name: 'My note' };
    const stale = { ...s, layoutVersion: 1, objects: [...s.objects.filter((o) => o.kind !== 'dimension'), note] };
    const back = swingSpaceLayoutOf(openSwingSpace(openFloorPlan({ ...p, scenarios: p.scenarios.map((x) => (x.id === s.id ? stale : x)) })))!;
    expect(back.objects.filter((o) => o.kind === 'dimension')).toHaveLength(6);
    expect(back.objects.some((o) => o.name === 'My note')).toBe(true);
  });

  it('is left alone by Update floor plan and is not the floor plan', () => {
    const base = createSampleProject();
    const p = openSwingSpace(base);
    expect(openFloorPlan(p).activeScenarioId).toBe(base.scenarios[0].id);
    expect(floorPlanIsOutdated(p)).toBe(floorPlanIsOutdated(base));
    const u = updateFloorPlan(p);
    expect(swingSpaceLayoutOf(u.project)).toBe(swingSpaceLayoutOf(p));
    expect(u.layouts).toBe(updateFloorPlan(base).layouts);
  });

  it('has no layout conflicts and survives saving', async () => {
    const { validate } = await import('@/lib/validation');
    const p = openSwingSpace(createSampleProject());
    const s = swingSpaceLayoutOf(p)!;
    expect(validate(s.objects, p.settings, {}).issues.filter((i) => i.severity === 'error').map((i) => i.message)).toEqual([]);
    expect(swingSpaceLayoutOf(parseProject(serializeProject(p)))?.objects.length).toBe(s.objects.length);
  });
});
