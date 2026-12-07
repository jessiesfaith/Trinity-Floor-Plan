'use client';

// Over the plan: the suite's address as a header, and a legend card listing the office's
// current furniture inventory (editable).

import { useState } from 'react';
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2, Check, Blocks } from 'lucide-react';
import type { Furniture, InventoryItem, Room } from '@/types/plan';
import { roomAt } from '@/lib/objects';
import { activeScenario, usePlanStore } from '@/store/usePlanStore';
import { inventoryKey, isCubicleFurniture, LONG_WALL, LONG_WALL_COLOR, SHORT_WALL, SHORT_WALL_COLOR, usedByItem } from '@/lib/cubicleParts';
import { floorPlanLayoutOf, hiddenCubeWalls, isWallsLayout, rebuildCubicleWalls } from '@/lib/wallsLayout';
import { blankInventoryItem, groupInventory } from '@/lib/inventory';
import { cubicleContents, cubicleStock, isSizesLayout, type StockRow } from '@/lib/sizesLayout';

const st = usePlanStore.getState;

export function PlanHeader() {
  const suite = usePlanStore((s) => s.project.address);
  const purpose = usePlanStore((s) => activeScenario(s.project).purpose);
  // The Old office and Swing space tabs are not the new suite, so they do not carry the suite's address.
  const address = purpose === 'old-office' ? 'Old office (moving from)' : purpose === 'swing-space' ? 'Swing space (temporary)' : suite;
  if (!address) return null;
  return (
    <div className="pointer-events-none absolute left-2 top-2 z-10 max-w-[calc(100%-14rem)] truncate rounded-md bg-navy/90 px-3 py-1 text-sm font-semibold text-white shadow sm:max-w-[calc(100%-24rem)]">
      {address}
    </div>
  );
}

export function InventoryLegend() {
  const items = usePlanStore((s) => s.project.inventory);
  const address = usePlanStore((s) => s.project.address);
  const shown = usePlanStore((s) => s.project.showInventory !== false);
  const [open, setOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1024);
  const [editing, setEditing] = useState(false);
  const objects = usePlanStore((s) => activeScenario(s.project).objects);
  if (!items || !shown) return null;
  const used = usedByItem(objects);
  // Only the Cubicle walls tab offers clearing desks etc.; the Cubicle sizes tab is for trying them.
  const partFurniture = isWallsLayout(activeScenario(st().project)) ? objects.filter(isCubicleFurniture).length : 0;
  const removePartFurniture = () => {
    if (!window.confirm(`Remove the ${partFurniture} desks, shelves and file cabinets from this layout and keep only the cube walls?`)) return;
    st().setObjects((objs) => objs.filter((o) => !isCubicleFurniture(o)));
    st().select([]);
  };

  // In the Cubicle walls tab: lay the walls out again from the floor plan's cubicles.
  const inWalls = isWallsLayout(activeScenario(st().project));
  const rebuild = () => {
    if (!window.confirm("Lay the cube walls out again from the floor plan's cubicles? Walls you moved, added or deleted here are replaced.")) return;
    st().commit((p) => rebuildCubicleWalls(p));
    st().select([]);
  };

  const setItems = (fn: (xs: InventoryItem[]) => InventoryItem[], key?: string) =>
    st().commit((p) => ({ ...p, inventory: fn(p.inventory ?? []) }), key);
  const patch = (id: string, k: keyof InventoryItem, v: InventoryItem[keyof InventoryItem]) =>
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, [k]: v } : x)), `inventory:${id}:${k}`);
  const total = items.reduce((n, x) => n + (x.qty ?? 0), 0);

  return (
    <div className={`absolute right-2 top-2 z-20 flex max-h-[calc(100%-4rem)] ${open ? 'w-[min(22rem,calc(100%-1rem))]' : 'w-auto'} flex-col rounded-lg border border-slate-300 bg-white/95 text-xs shadow-lg backdrop-blur`}>
      <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-1.5">
        <button className="flex flex-1 items-center gap-1 text-left font-semibold text-navy" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          Furniture inventory <span className="font-normal text-slate-500">· {total} pieces</span>
        </button>
        {open && (
          <button className="flex items-center gap-1 rounded border border-slate-300 px-1.5 py-0.5 text-slate-600 hover:text-navy" onClick={() => setEditing((e) => !e)}>
            {editing ? <Check className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
            {editing ? 'Done' : 'Edit'}
          </button>
        )}
      </div>
      {open && (
        <div className="min-h-0 overflow-y-auto px-3 py-2">
          {editing && (
            <label className="mb-2 block">
              <span className="text-[10px] uppercase tracking-wide text-slate-500">Plan header</span>
              <input
                className="mt-0.5 w-full rounded border border-slate-300 px-1.5 py-0.5"
                value={address ?? ''}
                onChange={(e) => st().commit((p) => ({ ...p, address: e.target.value }), 'address')}
              />
            </label>
          )}
          {!editing && inWalls && (
            <button className="mb-2 flex w-full items-center justify-center gap-1 rounded border border-teal-600 px-2 py-1 font-semibold text-teal-700 hover:bg-teal-50" onClick={rebuild}>
              <Blocks className="h-3.5 w-3.5" /> Lay walls out again from the floor plan
            </button>
          )}
          {!editing && partFurniture > 0 && (
            <button className="mb-2 flex w-full items-center justify-center gap-1 rounded border border-slate-300 px-2 py-1 text-slate-700 hover:bg-slate-50" onClick={removePartFurniture}>
              <Trash2 className="h-3.5 w-3.5" /> Show cube walls only (remove {partFurniture} desks, shelves, cabinets)
            </button>
          )}
          {!editing && used.size > 0 && <div className="mb-1 text-[10px] text-slate-500">Placed in this layout / owned shown on the right.</div>}
          {groupInventory(items).map((g) => (
            <div key={g.area} className="mb-2">
              <div className="mb-0.5 border-b border-slate-100 text-[10px] font-semibold uppercase tracking-wide text-teal-700">{g.area}</div>
              {g.items.map((x) =>
                editing ? (
                  <div key={x.id} className="mb-1 grid grid-cols-[2.5rem_1fr_auto] gap-1">
                    <input
                      className="rounded border border-slate-300 px-1 text-right"
                      inputMode="numeric"
                      value={x.qty ?? ''}
                      placeholder="?"
                      aria-label="Quantity"
                      onChange={(e) => {
                        const n = parseInt(e.target.value, 10);
                        patch(x.id, 'qty', Number.isFinite(n) ? n : null);
                      }}
                    />
                    <input className="rounded border border-slate-300 px-1" value={x.item} placeholder="Item" aria-label="Item" onChange={(e) => patch(x.id, 'item', e.target.value)} />
                    <button className="px-1 text-slate-400 hover:text-red-600" title="Remove" onClick={() => setItems((xs) => xs.filter((y) => y.id !== x.id))}>
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <span />
                    <input className="rounded border border-slate-300 px-1" value={x.size} placeholder="Size" aria-label="Size" onChange={(e) => patch(x.id, 'size', e.target.value)} />
                    <span />
                    <span />
                    <input className="rounded border border-slate-300 px-1 text-slate-500" value={x.area} placeholder="Area" aria-label="Area" onChange={(e) => patch(x.id, 'area', e.target.value)} />
                  </div>
                ) : (
                  <div key={x.id} className="flex gap-2 py-px">
                    <span className="w-6 shrink-0 text-right font-semibold tabular-nums text-navy">{x.qty ?? '?'}</span>
                    <span className="flex-1">{x.item}</span>
                    {x.size && <span className="text-right text-slate-500">{x.size}</span>}
                    {used.has(inventoryKey(x)) && (
                      <span className={`shrink-0 rounded px-1 font-semibold tabular-nums ${used.get(inventoryKey(x))! > (x.qty ?? 0) ? 'bg-red-100 text-red-700' : 'bg-teal-50 text-teal-700'}`} title="Placed in this layout / owned">
                        {used.get(inventoryKey(x))}/{x.qty ?? '?'}
                      </span>
                    )}
                  </div>
                ),
              )}
              {editing && (
                <button className="flex items-center gap-1 text-teal-700 hover:underline" onClick={() => setItems((xs) => [...xs, blankInventoryItem(g.area)])}>
                  <Plus className="h-3 w-3" /> Add to {g.area}
                </button>
              )}
            </div>
          ))}
          {editing && (
            <button className="flex items-center gap-1 font-semibold text-teal-700 hover:underline" onClick={() => setItems((xs) => [...xs, blankInventoryItem('New area')])}>
              <Plus className="h-3 w-3" /> Add an area
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Cubicle walls tab: how many cubicles, and long / short cube walls placed against what the office owns. */
export function WallCountBox() {
  const project = usePlanStore((s) => s.project);
  const [folded, setFolded] = useState(false);
  const walls = activeScenario(project);
  if (!isWallsLayout(walls)) return null;
  const plan = floorPlanLayoutOf(project);
  const cubicles = plan.objects.filter((o) => o.kind === 'furniture' && o.type === 'cubicle').length;
  const placed = (key: string) => walls.objects.filter((o) => o.kind === 'furniture' && o.inventoryItem === key).length;
  const owned = (key: string) => project.inventory?.find((x) => inventoryKey(x) === key)?.qty ?? null;
  const hidden = hiddenCubeWalls(walls.objects);
  const hiddenLong = hidden.filter((o) => o.kind === 'furniture' && o.inventoryItem === LONG_WALL).length;
  const hiddenShort = hidden.filter((o) => o.kind === 'furniture' && o.inventoryItem === SHORT_WALL).length;
  const rows = [
    { key: LONG_WALL, short: 'long walls', label: "Long walls (4')", color: LONG_WALL_COLOR, used: placed(LONG_WALL), have: owned(LONG_WALL) },
    { key: SHORT_WALL, short: 'short walls', label: "Short walls (2')", color: SHORT_WALL_COLOR, used: placed(SHORT_WALL), have: owned(SHORT_WALL) },
  ];
  return (
    <div className="absolute bottom-16 left-2 z-10 w-60 rounded-lg border border-slate-300 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur">
      <button className="mb-1 flex w-full items-center gap-1 text-left font-semibold text-navy" onClick={() => setFolded((f) => !f)} aria-expanded={!folded}>
        {folded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        Cube wall count
        {folded && <span className="ml-auto font-normal tabular-nums text-slate-600">{rows[0].used}/{rows[0].have ?? '?'} · {rows[1].used}/{rows[1].have ?? '?'}</span>}
      </button>
      {!folded && <>
      <div className="mb-1.5 flex justify-between border-b border-slate-100 pb-1">
        <span>Cubicles (floor plan)</span>
        <span className="font-semibold tabular-nums text-navy">{cubicles}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-2 gap-y-0.5 tabular-nums">
        <span className="text-[10px] uppercase tracking-wide text-slate-500" />
        <span className="text-right text-[10px] uppercase tracking-wide text-slate-500">Used</span>
        <span className="text-right text-[10px] uppercase tracking-wide text-slate-500">Have</span>
        <span className="text-right text-[10px] uppercase tracking-wide text-slate-500">Left</span>
        {rows.map((r) => {
          const left = r.have == null ? null : r.have - r.used;
          return [
            <span key={`${r.label}-l`} className="flex items-center gap-1.5 font-medium" style={{ color: r.color }}>
              <span className="inline-block h-1 w-4 rounded" style={{ background: r.color }} />
              {r.label}
            </span>,
            <span key={`${r.label}-u`} className="text-right font-semibold text-navy">{r.used}</span>,
            <span key={`${r.label}-h`} className="text-right text-slate-600">{r.have ?? '?'}</span>,
            <span key={`${r.label}-r`} className={`text-right font-semibold ${left != null && left < 0 ? 'text-red-700' : 'text-teal-700'}`}>{left ?? '?'}</span>,
          ];
        })}
      </div>
      {rows.some((r) => r.have != null && r.used > r.have) && <div className="mt-1.5 text-[10px] font-semibold text-red-700">More walls placed than the office has.</div>}
      {hidden.length > 0 && (
        <div className="mt-1.5 rounded bg-amber-50 px-1.5 py-1 text-[10px] text-amber-800">
          <b>{hidden.length}</b> of these ({hiddenLong} long, {hiddenShort} short) sit outside the sections shown here (Area A, Area B, Office 1, Kitchen), so they are hidden but still counted.
          <button
            className="mt-1 flex w-full items-center justify-center gap-1 rounded border border-amber-300 bg-white px-1 py-0.5 font-semibold text-amber-800 hover:bg-amber-100"
            onClick={() => {
              if (!window.confirm(`Delete the ${hidden.length} hidden cube walls outside the sections shown? (Ctrl+Z undoes it.)`)) return;
              const ids = new Set(hidden.map((o) => o.id));
              st().setObjects((objs) => objs.filter((o) => !ids.has(o.id)));
              st().select([]);
            }}
          >
            <Trash2 className="h-3 w-3" /> Delete the {hidden.length} hidden walls
          </button>
        </div>
      )}
      <div className="mt-2 flex gap-1.5 border-t border-slate-100 pt-1.5">
        {rows.map((r) => (
          <button
            key={r.key}
            disabled={!r.used}
            className="flex flex-1 items-center justify-center gap-1 rounded border border-slate-300 px-1 py-0.5 text-[10px] text-slate-700 hover:border-red-300 hover:text-red-700 disabled:opacity-40"
            onClick={() => {
              if (!window.confirm(`Delete all ${r.used} ${r.short} from this tab? (Ctrl+Z undoes it.)`)) return;
              st().setObjects((objs) => objs.filter((o) => !(o.kind === 'furniture' && o.inventoryItem === r.key)));
              st().select([]);
            }}
          >
            <Trash2 className="h-3 w-3" /> Delete all {r.short}
          </button>
        ))}
      </div>
      </>}
    </div>
  );
}

/** Presentation view of the floor plan: cubicles in total and per cubicle area, plus phone booths. */
export function CubicleCountBox() {
  const project = usePlanStore((s) => s.project);
  const view = usePlanStore((s) => s.view);
  const s = activeScenario(project);
  if (view !== 'presentation' || isWallsLayout(s)) return null;
  const cubicles = s.objects.filter((o): o is Furniture => o.kind === 'furniture' && o.type === 'cubicle');
  const booths = s.objects.filter((o) => o.kind === 'furniture' && o.type === 'phone-booth').length;
  const areas = s.objects.filter((o): o is Room => o.kind === 'room' && o.roomType === 'cubicle-area');
  const perArea = areas.map((a) => ({ name: a.name, n: cubicles.filter((c) => roomAt(s.objects, c)?.id === a.id).length }));
  const elsewhere = cubicles.length - perArea.reduce((t, a) => t + a.n, 0);
  const row = (label: string, n: number, strong = false) => (
    <div key={label} className={`flex justify-between ${strong ? 'border-b border-slate-100 pb-1 font-semibold text-navy' : ''}`}>
      <span>{label}</span>
      <span className="font-semibold tabular-nums text-navy">{n}</span>
    </div>
  );
  return (
    <div className="absolute left-2 top-12 z-10 w-52 rounded-lg border border-slate-300 bg-white/95 px-3 py-2 text-sm shadow-lg backdrop-blur">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Cubicle count</div>
      {row('Cubicles', cubicles.length, true)}
      <div className="mt-1 space-y-0.5 text-xs">
        {perArea.map((a) => row(a.name, a.n))}
        {elsewhere > 0 && row('Elsewhere', elsewhere)}
        {booths > 0 && row('Phone booths', booths)}
      </div>
    </div>
  );
}

/** Cubicle sizes tab: what furniture is in each sample cubicle, and whether it fits. */
export function CubicleFurnitureBox() {
  const scenario = usePlanStore((s) => activeScenario(s.project));
  const validation = usePlanStore((s) => s.validation);
  const [folded, setFolded] = useState(false);
  if (!isSizesLayout(scenario)) return null;
  const errorIds = new Set((validation?.issues ?? []).filter((i) => i.severity === 'error').flatMap((i) => i.objectIds));
  const cubes = cubicleContents(scenario.objects);
  const pieces = cubes.reduce((n, c) => n + c.furniture.length, 0);
  return (
    <div className="absolute bottom-16 left-2 z-10 max-h-[calc(100%-6rem)] w-64 overflow-y-auto rounded-lg border border-slate-300 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur">
      <button className="mb-1 flex w-full items-center gap-1 text-left font-semibold text-navy" onClick={() => setFolded((f) => !f)} aria-expanded={!folded}>
        {folded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        Cubicle furniture
        {folded && <span className="ml-auto font-normal tabular-nums text-slate-600">{pieces} pieces</span>}
      </button>
      {!folded && (
        <>
          {cubes.map(({ room, furniture }) => {
            const counts = new Map<string, number>();
            for (const f of furniture) counts.set(f.name, (counts.get(f.name) ?? 0) + 1);
            const bad = furniture.filter((f) => errorIds.has(f.id)).length;
            return (
              <div key={room.id} className="mb-1.5 border-b border-slate-100 pb-1 last:border-0">
                <div className="flex items-center justify-between font-semibold text-teal-700">
                  <span>{room.name}</span>
                  <span className={bad ? 'text-red-700' : furniture.length ? 'text-teal-700' : 'font-normal text-slate-400'}>
                    {!furniture.length ? 'empty' : bad ? `${bad} doesn't fit` : 'fits'}
                  </span>
                </div>
                {[...counts].map(([name, n]) => (
                  <div key={name} className="flex gap-2">
                    <span className="w-5 shrink-0 text-right font-semibold tabular-nums text-navy">{n}</span>
                    <span>{name}</span>
                  </div>
                ))}
              </div>
            );
          })}
          <CubicleStockTable />
          <div className="text-[10px] text-slate-500">Add pieces from Library → Cubicle furniture. Red means a piece sticks out of its cubicle or runs into a wall.</div>
        </>
      )}
    </div>
  );
}

/** Cubicle sizes tab: for every Cubicles inventory line, how many are used in this tab and how many are left.
 * Desks (long, short, corner) come first with their own subtotal, then the walls, shelves and cabinets. */
function CubicleStockTable() {
  const objects = usePlanStore((s) => activeScenario(s.project).objects);
  const inventory = usePlanStore((s) => s.project.inventory);
  const all = cubicleStock(objects, inventory ?? []);
  if (!all.length) return null;
  const deskOrder = ['Long desks', 'Short desks', 'Corner desks'];
  const desks = deskOrder.map((n) => all.find((r) => r.item === n)).filter((r): r is StockRow => !!r);
  const others = all.filter((r) => !desks.includes(r));
  const head = 'text-right text-[10px] uppercase tracking-wide text-slate-500';
  const line = (r: StockRow) => [
    <span key={`${r.key}-n`}>{r.item}</span>,
    <span key={`${r.key}-u`} className="text-right font-semibold text-navy">{r.used}</span>,
    <span key={`${r.key}-h`} className="text-right text-slate-600">{r.have ?? '?'}</span>,
    <span key={`${r.key}-l`} className={`text-right font-semibold ${r.left != null && r.left < 0 ? 'text-red-700' : 'text-teal-700'}`}>{r.left ?? '?'}</span>,
  ];
  const total = (label: string, rows: StockRow[]) => {
    const used = rows.reduce((n, r) => n + r.used, 0);
    const have = rows.reduce((n, r) => n + (r.have ?? 0), 0);
    const b = 'border-t border-slate-200 pt-0.5 pb-1';
    return [
      <span key={`${label}-n`} className={`${b} font-semibold text-navy`}>{label}</span>,
      <span key={`${label}-u`} className={`${b} text-right font-semibold text-navy`}>{used}</span>,
      <span key={`${label}-h`} className={`${b} text-right text-slate-600`}>{have}</span>,
      <span key={`${label}-l`} className={`${b} text-right font-semibold ${have - used < 0 ? 'text-red-700' : 'text-teal-700'}`}>{have - used}</span>,
    ];
  };
  return (
    <div className="mb-1.5 border-t border-slate-200 pt-1.5">
      <div className="mb-0.5 font-semibold text-navy">Cubicle inventory in this tab</div>
      <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-2 gap-y-0.5 tabular-nums">
        <span />
        <span className={head}>Used</span>
        <span className={head}>Have</span>
        <span className={head}>Unused</span>
        {desks.flatMap(line)}
        {desks.length > 0 && total('All desks', desks)}
        {others.flatMap(line)}
        {total('All pieces', all)}
      </div>
      {all.some((r) => r.left != null && r.left < 0) && <div className="mt-1 text-[10px] font-semibold text-red-700">Red: more used here than the office has.</div>}
    </div>
  );
}
