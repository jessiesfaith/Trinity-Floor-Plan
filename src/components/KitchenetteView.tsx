'use client';

// The Kitchenette wall view: the sink wall drawn straight on, with the cabinet plan below it to edit.
// Every change is saved with the plan and can be undone with the toolbar's Undo.

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { usePlanStore } from '@/store/usePlanStore';
import type { CabinetKind, CabinetPiece, DisplayUnits, Kitchenette } from '@/types/plan';
import { BACKSPLASH_GAP, COUNTER_HEIGHT, KIND_INFO, MICROWAVE, SINK_SHELF, LOWER_KINDS, TOE_KICK, UPPER_KINDS, UPPER_TOP, defaultKitchenette, setUpperTop, upperTopOf, movePiece, piece, rowFit, updateKitchenette } from '@/lib/kitchenette';
import { formatLength } from '@/lib/units';
import { LengthInput } from './LengthInput';

const st = usePlanStore.getState;
type Row = 'lower' | 'upper';

const change = (fn: (k: Kitchenette) => Kitchenette, key?: string) => st().commit((p) => updateKitchenette(p, fn), key);
const patchPiece = (row: Row, id: string, patch: Partial<CabinetPiece>, key?: string) =>
  change((k) => ({ ...k, [row]: k[row].map((x) => (x.id === id ? { ...x, ...patch } : x)) }), key);

export function KitchenetteView() {
  const stored = usePlanStore((s) => s.project.kitchenette);
  const units = usePlanStore((s) => s.project.settings.units);
  const name = usePlanStore((s) => s.project.name);
  const k = stored ?? defaultKitchenette();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const f = (v: number) => formatLength(v, units);

  return (
    <div className="absolute inset-0 z-30 overflow-y-auto bg-slate-50">
      <div className="mx-auto max-w-4xl px-4 py-5">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-navy">Kitchenette wall</h2>
            <p className="text-xs text-slate-500">The sink wall, seen straight on. Rows run left to right as you face the sink. Faint dashed lines show the shelves inside the cabinets.</p>
          </div>
          <span className="flex items-center gap-2 text-xs">
            <button
              className="flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-600 hover:bg-slate-100"
              title="Start again from the starting plan"
              onClick={() => confirm('Replace this cabinet plan with the starting plan? (Undo brings it back.)') && st().commit((p) => ({ ...p, kitchenette: defaultKitchenette() }))}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Start over
            </button>
            <button className="flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-navy hover:bg-slate-100" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
          </span>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
          <Elevation k={k} units={units} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
          <label className="flex items-center gap-2 font-semibold text-slate-600">
            Wall width
            <LengthInput className="w-24" value={k.wallWidth} units={units} min={12} onCommit={(v) => change((x) => ({ ...x, wallWidth: v }))} />
          </label>
          <label className="flex items-center gap-2 font-semibold text-slate-600">
            Ceiling height
            <LengthInput className="w-24" value={k.ceiling} units={units} min={UPPER_TOP} onCommit={(v) => change((x) => ({ ...x, ceiling: v }))} />
          </label>
          <label className="flex items-center gap-2 font-semibold text-slate-600">
            Wall cabinet tops
            <LengthInput className="w-24" value={upperTopOf(k)} units={units} min={COUNTER_HEIGHT + BACKSPLASH_GAP + 12} onCommit={(v) => change((x) => setUpperTop(x, Math.min(v, x.ceiling)))} />
          </label>
          <span className="text-slate-500">
            Counter {f(COUNTER_HEIGHT)} · wall cabinets {f(COUNTER_HEIGHT + BACKSPLASH_GAP)} to {f(upperTopOf(k))} above the floor
          </span>
        </div>

        <RowEditor title="Wall cabinets (upper row)" row="upper" kinds={UPPER_KINDS} k={k} units={units} />
        <RowEditor title="Base cabinets and appliances (lower row)" row="lower" kinds={LOWER_KINDS} k={k} units={units} />

        <label className="mt-3 block text-xs font-semibold text-slate-600">
          Notes
          <textarea
            value={k.notes}
            rows={2}
            placeholder="Measurements still to take, outlet and plumbing locations, finishes…"
            className="mt-1 w-full rounded border border-slate-200 bg-white px-2 py-1 text-sm font-normal outline-none focus:border-teal-500"
            onChange={(e) => change((x) => ({ ...x, notes: e.target.value }), 'kitchenette:notes')}
          />
        </label>
        <p className="mt-1 text-[11px] text-slate-500">
          The wall width is the kitchenette&apos;s top wall from the floor plan (7&apos;-9¾&quot;); the ceiling height is a guess until it is measured. Change either above.
        </p>
      </div>
      {mounted &&
        createPortal(
          <div className="checklist-print">
            <h1>{name ? `${name} – Kitchenette wall` : 'Kitchenette wall'}</h1>
            <p className="meta">Cabinet plan · Printed {new Date().toLocaleDateString()}</p>
            <Elevation k={k} units={units} />
            {k.notes && <p>{k.notes}</p>}
          </div>,
          document.body,
        )}
    </div>
  );
}

function RowEditor({ title, row, kinds, k, units }: { title: string; row: Row; kinds: CabinetKind[]; k: Kitchenette; units: DisplayUnits }) {
  const fit = rowFit(k, row);
  const f = (v: number) => formatLength(v, units);
  const status =
    Math.abs(fit.left) < 0.01 ? { text: 'fills the wall exactly', cls: 'text-teal-700' } : fit.left > 0 ? { text: `${f(fit.left)} of wall left`, cls: 'text-slate-500' } : { text: `${f(-fit.left)} too long for the wall`, cls: 'font-semibold text-red-600' };
  return (
    <section className="mt-3 rounded-lg border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 px-3 py-2">
        <h3 className="text-sm font-semibold text-navy">{title}</h3>
        <span className="text-xs">
          <span className="text-slate-600">
            {f(fit.used)} of {f(k.wallWidth)} ·{' '}
          </span>
          <span className={status.cls}>{status.text}</span>
        </span>
      </header>
      <ol className="divide-y divide-slate-100">
        {k[row].map((x, i) => {
          const info = KIND_INFO[x.kind];
          const open = x.kind === 'open-lower' || x.kind === 'open-upper';
          const tall = x.kind === 'fridge' || x.kind === 'tall' || row === 'upper';
          return (
            <li key={x.id} className="flex flex-wrap items-center gap-2 px-3 py-1.5 text-xs">
              <span className="w-5 text-right text-slate-400">{i + 1}</span>
              <select
                aria-label="Type"
                value={x.kind}
                className="rounded border border-slate-200 px-1 py-0.5"
                onChange={(e) => {
                  const kind = e.target.value as CabinetKind;
                  patchPiece(row, x.id, { kind, height: KIND_INFO[kind].height });
                }}
              >
                {kinds.map((kd) => (
                  <option key={kd} value={kd}>
                    {KIND_INFO[kd].label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1 text-slate-500">
                Width
                <LengthInput className="w-20" value={x.width} units={units} min={1} onCommit={(v) => patchPiece(row, x.id, { width: v })} />
              </label>
              {x.kind === 'fridge' && (
                <label className="flex items-center gap-1 text-slate-500">
                  Opens on
                  <select aria-label="Opens on" value={x.opens ?? 'left'} className="rounded border border-slate-200 px-1 py-0.5" onChange={(e) => patchPiece(row, x.id, { opens: e.target.value as 'left' | 'right' })}>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </label>
              )}
              {x.kind === 'sink-base' && (
                <label className="flex items-center gap-1 text-slate-500">
                  <input type="checkbox" checked={x.shelf !== undefined} onChange={(e) => patchPiece(row, x.id, { shelf: e.target.checked ? SINK_SHELF : undefined })} />
                  Shelf behind
                  {x.shelf !== undefined && <LengthInput className="w-20" value={x.shelf} units={units} min={COUNTER_HEIGHT + 1} onCommit={(v) => patchPiece(row, x.id, { shelf: v })} />}
                  {x.shelf !== undefined && <span>off the floor</span>}
                </label>
              )}
              {(x.kind === 'base' || x.kind === 'drawers') && (
                <label className="flex items-center gap-1 text-slate-500">
                  <input type="checkbox" checked={!!x.coffeeMaker} onChange={(e) => patchPiece(row, x.id, { coffeeMaker: e.target.checked || undefined })} />
                  Coffee maker on top
                </label>
              )}
              {(x.kind === 'microwave' || x.kind === 'microwave-cabinet') && (
                <label className="flex items-center gap-1 text-slate-500">
                  Microwave opens from
                  <select aria-label="Microwave opens from" value={x.microwaveOpens ?? 'right'} className="rounded border border-slate-200 px-1 py-0.5" onChange={(e) => patchPiece(row, x.id, { microwaveOpens: e.target.value as 'left' | 'right' })}>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </label>
              )}
              {x.kind === 'microwave-cabinet' && (
                <label className="flex items-center gap-1 text-slate-500">
                  Microwave
                  <select aria-label="Microwave position" value={x.place ?? 'center'} className="rounded border border-slate-200 px-1 py-0.5" onChange={(e) => patchPiece(row, x.id, { place: e.target.value as 'left' | 'center' | 'right' })}>
                    <option value="left">On the left</option>
                    <option value="center">In the middle</option>
                    <option value="right">On the right</option>
                  </select>
                </label>
              )}
              {tall && !open && (
                <label className="flex items-center gap-1 text-slate-500">
                  Height
                  <LengthInput className="w-20" value={x.height} units={units} min={1} onCommit={(v) => patchPiece(row, x.id, { height: v })} />
                </label>
              )}
              <input
                value={x.label ?? ''}
                placeholder={info.label}
                aria-label="Label"
                className="min-w-[6rem] flex-1 rounded border border-slate-200 px-1.5 py-0.5"
                onChange={(e) => patchPiece(row, x.id, { label: e.target.value || undefined }, `kitchenette:label:${x.id}`)}
              />
              <span className="flex items-center gap-0.5">
                <button className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-navy disabled:opacity-30" title="Move left" disabled={i === 0} onClick={() => change((kk) => movePiece(kk, row, x.id, -1))}>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-navy disabled:opacity-30" title="Move right" disabled={i === k[row].length - 1} onClick={() => change((kk) => movePiece(kk, row, x.id, 1))}>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Remove" onClick={() => change((kk) => ({ ...kk, [row]: kk[row].filter((y) => y.id !== x.id) }))}>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-1 border-t border-slate-100 px-3 py-2">
        {kinds.map((kd) => (
          <button
            key={kd}
            className="flex items-center gap-1 rounded border border-teal-600/40 px-2 py-0.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
            onClick={() => change((kk) => ({ ...kk, [row]: [...kk[row], piece(kd)] }))}
          >
            <Plus className="h-3 w-3" /> {KIND_INFO[kd].label}
          </button>
        ))}
      </div>
    </section>
  );
}

const LINE = '#14213d';
const CAB = '#f3ead9';
const FS = 3.2; // label size, inches

/** The wall drawn to scale, 1 unit = 1 inch, floor at the bottom. */
function Elevation({ k, units }: { k: Kitchenette; units: DisplayUnits }) {
  const f = (v: number) => formatLength(v, units);
  const H = k.ceiling;
  const lowerUsed = rowFit(k, 'lower').used;
  const upperUsed = rowFit(k, 'upper').used;
  const W = Math.max(k.wallWidth, lowerUsed, upperUsed);
  const y = (h: number) => H - h; // height above the floor -> drawing y
  const padL = 26;
  const padR = 8;
  const padT = 8;
  const padB = 26;

  const lower: { x: number; p: CabinetPiece }[] = [];
  let x = 0;
  for (const p of k.lower) {
    lower.push({ x, p });
    x += p.width;
  }
  const upper: { x: number; p: CabinetPiece }[] = [];
  x = 0;
  for (const p of k.upper) {
    upper.push({ x, p });
    x += p.width;
  }
  const counter = lower.filter(({ p }) => ['base', 'sink-base', 'drawers', 'dishwasher'].includes(p.kind));

  const text = (tx: number, ty: number, s: string, opts: { size?: number; color?: string; weight?: number; anchor?: 'start' | 'middle' | 'end'; rotate?: boolean } = {}) => (
    <text
      x={tx}
      y={ty}
      fontSize={opts.size ?? FS}
      fill={opts.color ?? LINE}
      fontWeight={opts.weight ?? 400}
      textAnchor={opts.anchor ?? 'middle'}
      dominantBaseline="middle"
      transform={opts.rotate ? `rotate(-90 ${tx} ${ty})` : undefined}
      fontFamily="system-ui, sans-serif"
    >
      {s}
    </text>
  );
  /** Faint dashed lines for the shelves inside a cabinet: about one every 14" of height. */
  const shelves = (x0: number, top: number, w: number, h: number) => {
    const n = h < 18 ? 0 : Math.max(1, Math.round(h / 14) - 1);
    return Array.from({ length: n }, (_, i) => {
      const sy = top + (h / (n + 1)) * (i + 1);
      return <line key={`sh${x0}-${top}-${i}`} x1={x0 + 1.5} x2={x0 + w - 1.5} y1={sy} y2={sy} stroke="#94a3b8" strokeWidth={0.3} strokeDasharray="1.2 1" opacity={0.75} />;
    });
  };
  /** Doors on a cabinet front; a single door's handle can be put on either edge, at a given height. */
  const doors = (x0: number, top: number, w: number, h: number, handlesLow = false, handleSide: 'left' | 'right' = 'right', handleY?: number) => {
    const n = w >= 27 ? 2 : 1;
    const out = [];
    for (let i = 0; i < n; i++) {
      const dx = x0 + (w / n) * i + 0.75;
      out.push(<rect key={i} x={dx} y={top + 0.75} width={w / n - 1.5} height={h - 1.5} fill="none" stroke={LINE} strokeWidth={0.3} rx={0.5} />);
      const hx = n === 2 ? (i === 0 ? dx + w / n - 3.5 : dx + 2) : handleSide === 'left' ? dx + 2 : dx + w / n - 3.5;
      const hy = handleY ?? (handlesLow ? top + h - 7 : top + 3);
      out.push(<line key={`h${i}`} x1={hx + 0.75} x2={hx + 0.75} y1={hy} y2={hy + 4} stroke={LINE} strokeWidth={0.5} strokeLinecap="round" />);
    }
    return out;
  };

  return (
    <svg viewBox={`${-padL} ${-padT} ${W + padL + padR} ${H + padT + padB}`} className="mx-auto h-auto max-h-[65vh] w-full" role="img" aria-label="Kitchenette wall elevation">
      {/* Wall, ceiling and floor */}
      <rect x={0} y={0} width={k.wallWidth} height={H} fill="#f8fafc" stroke="#94a3b8" strokeWidth={0.4} />
      <line x1={-4} x2={W + 4} y1={H} y2={H} stroke={LINE} strokeWidth={1} />
      {text(k.wallWidth / 2, 3, `Ceiling ${f(H)}`, { color: '#64748b', size: 2.8 })}

      {/* Upper row */}
      {upper.map(({ x: ux, p }) => {
        const top = y(upperTopOf(k));
        const label = p.label || KIND_INFO[p.kind].label;
        if (p.kind === 'open-upper')
          return (
            <g key={p.id}>
              <rect x={ux} y={top} width={p.width} height={upperTopOf(k) - COUNTER_HEIGHT - BACKSPLASH_GAP} fill="none" stroke="#cbd5e1" strokeDasharray="1.5 1.5" strokeWidth={0.3} />
              {p.width >= 14 && text(ux + p.width / 2, top + 6, label, { color: '#94a3b8', size: Math.min(FS, p.width / 6) })}
            </g>
          );
        if (p.kind === 'microwave-cabinet') {
          // Cabinet box with the microwave in a cubby at the bottom. In the middle: side doors beside it and
          // doors across the top; to one side: one full-height door beside it and one door above it.
          const mw = Math.min(MICROWAVE.width, p.width - 0.75);
          const mh = Math.min(MICROWAVE.height, p.height - 6);
          const where = p.place ?? 'center';
          const mx = where === 'left' ? ux + 0.75 : where === 'right' ? ux + p.width - mw - 0.75 : ux + (p.width - mw) / 2;
          const my = top + p.height - mh - 0.75;
          const leftGap = mx - ux;
          const rightGap = ux + p.width - (mx + mw);
          return (
            <g key={p.id}>
              <rect x={ux} y={top} width={p.width} height={p.height} fill={CAB} stroke={LINE} strokeWidth={0.5} />
              {shelves(ux, top, p.width, p.height - mh - 1.5)}
              {where === 'center' ? (
                <>
                  {doors(ux, top, p.width, p.height - mh - 1.5, true)}
                  {leftGap >= 3 && doors(ux, my - 0.75, leftGap, mh + 1.5, true)}
                  {rightGap >= 3 && doors(mx + mw, my - 0.75, rightGap, mh + 1.5, true)}
                </>
              ) : (
                // Microwave to one side: a pair of large doors, one full height beside it and one above it,
                // opening from where they meet with the handles side by side (like the sink base's doors).
                (where === 'right' ? leftGap : rightGap) >= 3 ? (
                  <>
                    {where === 'right'
                      ? doors(ux, top, leftGap, p.height, true, 'right', top + p.height - mh - 1.5 - 7)
                      : doors(mx + mw, top, rightGap, p.height, true, 'left', top + p.height - mh - 1.5 - 7)}
                    {doors(where === 'right' ? mx - 0.75 : ux, top, mw + 0.75, p.height - mh - 1.5, true, where === 'right' ? 'left' : 'right')}
                  </>
                ) : (
                  // No room beside the microwave: just one door above it.
                  doors(ux, top, p.width, p.height - mh - 1.5, true, where === 'right' ? 'left' : 'right')
                )
              )}
              <rect x={mx} y={my} width={mw} height={mh} fill="#e5e7eb" stroke={LINE} strokeWidth={0.4} rx={0.6} />
              {/* Window and control panel: the controls are on the side the door opens from. */}
              <rect x={p.microwaveOpens === 'left' ? mx + 5 : mx + 1} y={my + 1} width={mw - 6} height={mh - 2} fill="#475569" rx={0.4} />
              <rect x={p.microwaveOpens === 'left' ? mx + 1 : mx + mw - 4} y={my + 1} width={3} height={mh - 2} fill="#cbd5e1" />
              {(() => {
                // The name stacked on two lines, one either side of the shelf line, so the shelf shows.
                const mid = top + (p.height - mh - 1.5) / 2;
                const i = label.indexOf(' ');
                const [l1, l2] = i > 0 ? [label.slice(0, i), label.slice(i + 1)] : [label, ''];
                const size = Math.min(FS, p.width / 6.5);
                return (
                  <>
                    {text(ux + p.width / 2, mid - size, l1, { size })}
                    {l2 && text(ux + p.width / 2, mid + size, l2, { size })}
                  </>
                );
              })()}
              {text(ux + p.width / 2, top - 3, f(p.width), { color: '#c04848', size: 2.8 })}
            </g>
          );
        }
        if (p.kind === 'microwave') {
          // Hung with its bottom level with the wall cabinets' bottoms.
          const mt = y(COUNTER_HEIGHT + BACKSPLASH_GAP + p.height);
          const win = Math.max(4, p.width - 8);
          return (
            <g key={p.id}>
              <rect x={ux} y={mt} width={p.width} height={p.height} fill="#e5e7eb" stroke={LINE} strokeWidth={0.5} rx={0.8} />
              <rect x={p.microwaveOpens === 'left' ? ux + p.width - 1.2 - win : ux + 1.2} y={mt + 1.2} width={win} height={p.height - 2.4} fill="#475569" rx={0.5} />
              <rect x={p.microwaveOpens === 'left' ? ux + 1.2 : ux + win + 2.2} y={mt + 1.2} width={Math.max(1, p.width - win - 3.4)} height={p.height - 2.4} fill="#cbd5e1" />
              {text(ux + p.width / 2, mt - 3, `${label} ${f(p.width)}`, { size: 2.6 })}
              {text(ux + p.width / 2, mt + p.height + 3, `${f(p.height)} tall`, { color: '#64748b', size: 2.3 })}
            </g>
          );
        }
        return (
          <g key={p.id}>
            <rect x={ux} y={top} width={p.width} height={p.height} fill={CAB} stroke={LINE} strokeWidth={0.5} />
            {shelves(ux, top, p.width, p.height)}
            {doors(ux, top, p.width, p.height, true)}
            {text(ux + p.width / 2, top + p.height / 2, label, { size: Math.min(FS, p.width / 7) })}
            {text(ux + p.width / 2, top - 3, f(p.width), { color: '#c04848', size: 2.8 })}
          </g>
        );
      })}

      {/* Countertop across the counter-height pieces */}
      {counter.map(({ x: cx, p }) => (
        <rect key={`top-${p.id}`} x={cx - 0.01} y={y(COUNTER_HEIGHT)} width={p.width + 0.02} height={1.5} fill="#9ca3af" />
      ))}

      {/* Lower row */}
      {lower.map(({ x: lx, p }) => {
        const label = p.label || KIND_INFO[p.kind].label;
        const cabTop = y(COUNTER_HEIGHT - 1.5);
        const cabH = COUNTER_HEIGHT - 1.5 - TOE_KICK;
        const g = [];
        if (p.kind === 'open-lower') {
          g.push(<rect key="o" x={lx} y={y(COUNTER_HEIGHT)} width={p.width} height={COUNTER_HEIGHT} fill="none" stroke="#cbd5e1" strokeDasharray="1.5 1.5" strokeWidth={0.3} />);
          g.push(<g key="t">{text(lx + p.width / 2, y(COUNTER_HEIGHT / 2), label, { color: '#94a3b8', size: Math.min(FS, p.width / 5) })}</g>);
        } else if (p.kind === 'fridge' || p.kind === 'tall') {
          const top = y(p.height);
          g.push(<rect key="b" x={lx} y={top} width={p.width} height={p.height} fill={p.kind === 'fridge' ? '#e5e7eb' : CAB} stroke={LINE} strokeWidth={0.5} rx={p.kind === 'fridge' ? 1 : 0} />);
          if (p.kind === 'fridge') {
            g.push(<line key="split" x1={lx} x2={lx + p.width} y1={top + p.height * 0.32} y2={top + p.height * 0.32} stroke={LINE} strokeWidth={0.3} />);
            const hx = p.opens === 'right' ? lx + p.width - 3 : lx + 3; // handles on the side the doors open
            g.push(<line key="h1" x1={hx} x2={hx} y1={top + p.height * 0.18} y2={top + p.height * 0.28} stroke={LINE} strokeWidth={0.7} strokeLinecap="round" />);
            g.push(<line key="h2" x1={hx} x2={hx} y1={top + p.height * 0.36} y2={top + p.height * 0.5} stroke={LINE} strokeWidth={0.7} strokeLinecap="round" />);
          } else {
            g.push(<g key="sh">{shelves(lx, top, p.width, p.height - TOE_KICK)}</g>);
            g.push(<g key="d">{doors(lx, top, p.width, p.height - TOE_KICK)}</g>);
          }
          g.push(<g key="t">{text(lx + p.width / 2, top + p.height * 0.62, label, { size: Math.min(FS, p.width / 7) })}</g>);
          g.push(<g key="ht">{text(lx + p.width / 2, top + p.height * 0.62 + 4.5, f(p.height) + ' tall', { color: '#64748b', size: 2.5 })}</g>);
        } else {
          g.push(<rect key="b" x={lx} y={cabTop} width={p.width} height={cabH} fill={p.kind === 'dishwasher' ? '#e5e7eb' : CAB} stroke={LINE} strokeWidth={0.5} />);
          g.push(<rect key="toe" x={lx + 0.5} y={y(TOE_KICK)} width={p.width - 1} height={TOE_KICK} fill="#475569" />);
          if (p.kind === 'drawers') {
            const n = 3;
            for (let i = 0; i < n; i++) {
              const dy = cabTop + (cabH / n) * i;
              g.push(<rect key={`dr${i}`} x={lx + 0.75} y={dy + 0.75} width={p.width - 1.5} height={cabH / n - 1.5} fill="none" stroke={LINE} strokeWidth={0.3} rx={0.5} />);
              g.push(<line key={`dh${i}`} x1={lx + p.width / 2 - 2.5} x2={lx + p.width / 2 + 2.5} y1={dy + 2.5} y2={dy + 2.5} stroke={LINE} strokeWidth={0.5} strokeLinecap="round" />);
            }
          } else if (p.kind === 'dishwasher') {
            g.push(<rect key="ctl" x={lx + 0.75} y={cabTop + 0.75} width={p.width - 1.5} height={4} fill="#cbd5e1" stroke={LINE} strokeWidth={0.3} />);
            g.push(<line key="dh" x1={lx + 3} x2={lx + p.width - 3} y1={cabTop + 7} y2={cabTop + 7} stroke={LINE} strokeWidth={0.6} strokeLinecap="round" />);
          } else {
            // A drawer (or the sink's false front) across the top, doors below.
            const dh = 6;
            g.push(<rect key="dr" x={lx + 0.75} y={cabTop + 0.75} width={p.width - 1.5} height={dh - 1} fill="none" stroke={LINE} strokeWidth={0.3} rx={0.5} />);
            if (p.kind === 'sink-base')
              // Two tiny tip-out drawers at the ends of the sink's top panel, each with its handle.
              for (const tx of [lx + 1.75, lx + p.width - 8.75]) {
                g.push(<rect key={`tipbox${tx}`} x={tx} y={cabTop + 1.5} width={7} height={3.5} fill="none" stroke={LINE} strokeWidth={0.3} rx={0.4} />);
                g.push(<line key={`tip${tx}`} x1={tx + 1.5} x2={tx + 5.5} y1={cabTop + 3.25} y2={cabTop + 3.25} stroke={LINE} strokeWidth={0.5} strokeLinecap="round" />);
              }
            if (p.kind === 'base') g.push(<line key="drh" x1={lx + p.width / 2 - 2.5} x2={lx + p.width / 2 + 2.5} y1={cabTop + 3} y2={cabTop + 3} stroke={LINE} strokeWidth={0.5} strokeLinecap="round" />);
            // Shelves behind the doors (not under the sink, where the plumbing goes).
            if (p.kind === 'base') g.push(<g key="sh">{shelves(lx, cabTop + dh, p.width, cabH - dh)}</g>);
            g.push(<g key="d">{doors(lx, cabTop + dh, p.width, cabH - dh)}</g>);
          }
          if (p.kind === 'sink-base') {
            // Sink bowl (dashed, in the counter) and faucet.
            const cx = lx + p.width / 2;
            const top = y(COUNTER_HEIGHT);
            g.push(<rect key="bowl" x={cx - Math.min(13, p.width / 2 - 3)} y={top} width={Math.min(26, p.width - 6)} height={8} fill="none" stroke="#64748b" strokeDasharray="1 1" strokeWidth={0.3} />);
            if (p.shelf !== undefined) {
              // The shelf on the wall behind the sink, with two brackets under it.
              const sy = y(p.shelf);
              g.push(<rect key="shelf" x={lx + 1} y={sy} width={p.width - 2} height={1} fill="#b08d57" stroke={LINE} strokeWidth={0.25} />);
              for (const bx of [lx + 4, lx + p.width - 4]) g.push(<path key={`br${bx}`} d={`M ${bx} ${sy + 1} v 3 l -2 -3`} fill="none" stroke={LINE} strokeWidth={0.35} />);
              g.push(<g key="shelft">{text(lx + 2, sy - 2, `Shelf ${f(p.shelf)}`, { color: '#64748b', size: 2.3, anchor: 'start' })}</g>);
            }
            g.push(<path key="fau" d={`M ${cx} ${top} V ${top - 9} Q ${cx} ${top - 12} ${cx + 3} ${top - 12} H ${cx + 6} V ${top - 10}`} fill="none" stroke={LINE} strokeWidth={0.8} strokeLinecap="round" />);
          }
          g.push(<g key="t">{text(lx + p.width / 2, cabTop + cabH * 0.62, label, { size: Math.min(FS, p.width / 7) })}</g>);
          if (p.coffeeMaker) {
            // The coffee maker's spot on the counter: about 9" wide and 14" tall.
            const cw = Math.min(9, p.width - 2);
            const cx = lx + (p.width - cw) / 2;
            const ct = y(COUNTER_HEIGHT + 14);
            g.push(
              <g key="coffee">
                <rect x={cx} y={ct} width={cw} height={3} fill="#1f2937" rx={0.5} />
                <rect x={cx + cw - 3} y={ct + 3} width={3} height={10.5} fill="#1f2937" />
                <rect x={cx} y={y(COUNTER_HEIGHT + 1)} width={cw} height={1} fill="#1f2937" />
                <path d={`M ${cx + 1} ${ct + 6} h 4.5 v 5.5 q 0 1.5 -1.5 1.5 h -1.5 q -1.5 0 -1.5 -1.5 Z`} fill="#93c5fd" stroke="#1f2937" strokeWidth={0.3} />
                {text(lx + p.width / 2, ct - 2.5, 'Coffee maker', { size: 2.5, weight: 600, color: '#7c2d12' })}
              </g>,
            );
          }
        }
        g.push(<g key="w">{text(lx + p.width / 2, H + 4.5, f(p.width), { color: '#c04848', size: 2.8 })}</g>);
        g.push(<line key="tick" x1={lx} x2={lx} y1={H + 1.5} y2={H + 7} stroke="#c04848" strokeWidth={0.25} />);
        return <g key={p.id}>{g}</g>;
      })}
      {lower.length > 0 && <line x1={lowerUsed} x2={lowerUsed} y1={H + 1.5} y2={H + 7} stroke="#c04848" strokeWidth={0.25} />}

      {/* The wall's width */}
      <line x1={0} x2={k.wallWidth} y1={H + 13} y2={H + 13} stroke="#c04848" strokeWidth={0.3} />
      <line x1={0} x2={0} y1={H + 10} y2={H + 16} stroke="#c04848" strokeWidth={0.3} />
      <line x1={k.wallWidth} x2={k.wallWidth} y1={H + 10} y2={H + 16} stroke="#c04848" strokeWidth={0.3} />
      {text(k.wallWidth / 2, H + 18.5, `Wall ${f(k.wallWidth)}`, { color: '#c04848', weight: 600 })}
      {W > k.wallWidth + 0.01 && <rect x={k.wallWidth} y={0} width={W - k.wallWidth} height={H} fill="rgba(220,38,38,0.08)" />}

      {/* Heights off the floor, on the left */}
      {[
        [COUNTER_HEIGHT, 'Counter'],
        [COUNTER_HEIGHT + BACKSPLASH_GAP, 'Cabinets'],
        [upperTopOf(k), 'Top'],
      ].map(([h, l]) => (
        <g key={l as string}>
          <line x1={-6} x2={0} y1={y(h as number)} y2={y(h as number)} stroke="#64748b" strokeWidth={0.25} />
          {text(-7, y(h as number), `${l} ${f(h as number)}`, { anchor: 'end', color: '#64748b', size: 2.5 })}
        </g>
      ))}
    </svg>
  );
}
