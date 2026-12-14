// Built-in furniture library. Dimensions are typical catalog sizes (inches) and
// are fully editable after placement; users can also save their own templates.

import type { FurnitureTemplate } from '@/types/plan';

const T = (t: Omit<FurnitureTemplate, 'builtIn'>): FurnitureTemplate => ({ ...t, builtIn: true });

export const BUILT_IN_TEMPLATES: FurnitureTemplate[] = [
  T({ id: 'cub-4x4', label: 'Cubicle 4×4', category: 'Workstations', type: 'cubicle', width: 48, depth: 48, color: '#cfe8e7', isWorkstation: true, seats: 1, access: 'front-aisle', partitionHeight: 53, deskType: 'Standard' }),
  T({ id: 'cub-4x5', label: 'Cubicle 4×5', category: 'Workstations', type: 'cubicle', width: 48, depth: 60, color: '#cfe8e7', isWorkstation: true, seats: 1, access: 'front-aisle', partitionHeight: 53, deskType: 'Standard' }),
  T({ id: 'cub-5x5', label: 'Cubicle 5×5', category: 'Workstations', type: 'cubicle', width: 60, depth: 60, color: '#cfe8e7', isWorkstation: true, seats: 1, access: 'front-aisle', partitionHeight: 53, deskType: 'Standard' }),
  T({ id: 'cub-6x6', label: 'Cubicle 6×6', category: 'Workstations', type: 'cubicle', width: 72, depth: 72, color: '#cfe8e7', isWorkstation: true, seats: 1, access: 'front-aisle', partitionHeight: 53, deskType: 'Standard' }),
  T({ id: 'desk-single', label: 'Single desk 60×30', category: 'Workstations', type: 'desk', width: 60, depth: 30, color: '#e7dcc8', isWorkstation: true, seats: 1, access: 'front-chair', deskType: 'Single' }),
  T({ id: 'desk-shared-2', label: 'Shared desk (2-person)', category: 'Workstations', type: 'shared-desk', width: 60, depth: 60, color: '#e7dcc8', isWorkstation: true, seats: 2, access: 'both-chair', deskType: 'Shared 2-person' }),
  T({ id: 'bench-4', label: 'Bench', category: 'Workstations', type: 'bench', width: 120, depth: 60, color: '#e7dcc8', isWorkstation: true, seats: 4, access: 'both-chair', deskType: 'Bench 4-person' }),
  T({ id: 'bench-6', label: 'Bench (6-person)', category: 'Workstations', type: 'bench', width: 180, depth: 60, color: '#e7dcc8', isWorkstation: true, seats: 6, access: 'both-chair', deskType: 'Bench 6-person' }),
  T({ id: 'desk-l', label: 'L-shaped desk 60×60', category: 'Workstations', type: 'l-desk', width: 60, depth: 60, color: '#e7dcc8', isWorkstation: true, seats: 1, access: 'front-chair', deskType: 'L-shaped' }),
  T({ id: 'phone-booth', label: 'Phone booth (1-person)', category: 'Workstations', type: 'phone-booth', width: 40, depth: 40, color: '#dfe7f3', isWorkstation: false, seats: 0, access: 'none', deskType: '' }),
  // Cube walls: build cubicles wall by wall from the office's own stock. Each counts against its
  // inventory line; long walls draw blue and short walls amber so they are easy to tell apart.
  T({ id: 'part-wall-4', label: "Long cube wall 4'", category: 'Cube walls', type: 'partition', width: 48, depth: 2, color: '#2563eb', isWorkstation: false, seats: 0, access: 'none', partitionHeight: 53, deskType: '', overlapsAllowed: true, inventoryItem: 'Cubicles|Long cubicle walls' }),
  T({ id: 'part-wall-2', label: "Short cube wall 2'", category: 'Cube walls', type: 'partition', width: 24, depth: 2, color: '#d97706', isWorkstation: false, seats: 0, access: 'none', partitionHeight: 53, deskType: '', overlapsAllowed: true, inventoryItem: 'Cubicles|Short cubicle walls' }),
  // Cubicle furniture the office owns, to try out inside a cubicle (Cubicle sizes tab). Pieces may
  // overlap (cabinets under desks, shelves above them); each counts against its inventory line.
  T({ id: 'part-desk-corner', label: "Corner desk 4'×4'", category: 'Cubicle furniture', type: 'l-desk', width: 48, depth: 48, color: '#e7dcc8', isWorkstation: false, seats: 0, access: 'none', deskType: 'Corner', overlapsAllowed: true, inventoryItem: 'Cubicles|Corner desks' }),
  T({ id: 'part-desk-long', label: "Long desk 4'×2'", category: 'Cubicle furniture', type: 'desk', width: 48, depth: 24, color: '#e7dcc8', isWorkstation: false, seats: 0, access: 'none', deskType: 'Long', overlapsAllowed: true, inventoryItem: 'Cubicles|Long desks' }),
  T({ id: 'part-desk-short', label: "Short desk 2'×2'", category: 'Cubicle furniture', type: 'desk', width: 24, depth: 24, color: '#e7dcc8', isWorkstation: false, seats: 0, access: 'none', deskType: 'Short', overlapsAllowed: true, inventoryItem: 'Cubicles|Short desks' }),
  T({ id: 'part-shelf', label: "Hanging shelf 4'", category: 'Cubicle furniture', type: 'shelving', width: 48, depth: 12, color: '#c8ced8', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true, inventoryItem: 'Cubicles|Hanging shelves (in cubicles)' }),
  T({ id: 'part-file-small', label: 'File cabinet (small)', category: 'Cubicle furniture', type: 'filing-cabinet', width: 15, depth: 20, color: '#b9c2cf', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true, inventoryItem: 'Cubicles|Small file cabinets' }),
  T({ id: 'part-file-long', label: 'File cabinet (long)', category: 'Cubicle furniture', type: 'filing-cabinet', width: 30, depth: 20, color: '#b9c2cf', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true, inventoryItem: 'Cubicles|Long file cabinets' }),
  T({ id: 'chair', label: 'Office chair', category: 'Seating', type: 'chair', width: 24, depth: 24, color: '#5b6b8c', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  T({ id: 'conf-8', label: 'Conference table 8-seat', category: 'Tables', type: 'conference-table', width: 120, depth: 48, color: '#d9c7a7', isWorkstation: false, seats: 8, access: 'none', deskType: '' }),
  T({ id: 'conf-12', label: 'Conference table 12-seat', category: 'Tables', type: 'conference-table', width: 168, depth: 54, color: '#d9c7a7', isWorkstation: false, seats: 12, access: 'none', deskType: '' }),
  T({ id: 'round-table-42', label: 'Round table 42"', category: 'Tables', type: 'round-table', width: 42, depth: 42, color: '#d9c7a7', isWorkstation: false, seats: 0, access: 'none', deskType: '' }),
  T({ id: 'tv-65', label: 'Wall TV 65"', category: 'Equipment', type: 'tv', width: 57, depth: 4, color: '#1f2937', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  T({ id: 'whiteboard-6', label: "Whiteboard 6'", category: 'Equipment', type: 'whiteboard', width: 72, depth: 3, color: '#f8fafc', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  T({ id: 'storage-cab', label: 'Storage cabinet', category: 'Storage', type: 'storage-cabinet', width: 36, depth: 18, color: '#b9c2cf', isWorkstation: false, seats: 0, access: 'none', deskType: '' }),
  T({ id: 'filing-cab', label: 'Filing cabinet (lateral)', category: 'Storage', type: 'filing-cabinet', width: 30, depth: 20, color: '#b9c2cf', isWorkstation: false, seats: 0, access: 'none', deskType: '' }),
  T({ id: 'shelving', label: 'Shelving unit', category: 'Storage', type: 'shelving', width: 48, depth: 18, color: '#c8ced8', isWorkstation: false, seats: 0, access: 'none', deskType: '' }),
  T({ id: 'fridge', label: 'Refrigerator', category: 'Equipment', type: 'custom', width: 33.5, depth: 30, color: '#e5e7eb', isWorkstation: false, seats: 0, access: 'none', deskType: '' }), // 33½" x 30" x 67" H, as on the inventory list
  T({ id: 'printer', label: 'Printer / copier', category: 'Equipment', type: 'printer', width: 30, depth: 26, color: '#9aa5b8', isWorkstation: false, seats: 0, access: 'none', deskType: '' }),
  // Building column: drawn solid, in every view. It may overlap what it is boxed around (e.g. an HVAC unit).
  T({ id: 'column', label: "Column 2'-6\"×2'-0\"", category: 'Architecture', type: 'column', width: 30, depth: 24, color: '#8a94a6', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  T({ id: 'partition', label: 'Interior partition 6ft', category: 'Architecture', type: 'partition', width: 72, depth: 3, color: '#7a869a', isWorkstation: false, seats: 0, access: 'none', partitionHeight: 53, deskType: '' }),
  // Existing outlet marker: a small green dot that can sit on a wall without being flagged as a clash.
  T({ id: 'outlet', label: 'Outlet (existing)', category: 'Electrical', type: 'outlet', width: 10, depth: 10, color: '#16a34a', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  // "Ring and String" (new outlet to install): a red ring with a smaller ring inside, like the round markers used before.
  T({ id: 'outlet-new', label: 'Ring and String', category: 'Electrical', type: 'new-outlet', width: 14, depth: 14, color: '#dc2626', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  // HVAC sensor markers: small squares, placed like the outlet dot (on a wall is fine).
  // Orange = existing sensor, red = new sensor to install.
  T({ id: 'hvac-sensor', label: 'HVAC sensor (existing)', category: 'Electrical', type: 'sensor', width: 10, depth: 10, color: '#f97316', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  T({ id: 'hvac-sensor-new', label: 'HVAC sensor (new)', category: 'Electrical', type: 'sensor', width: 10, depth: 10, color: '#dc2626', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  // Ceiling light marker: a yellow circle with an X (the usual lighting symbol). It is on the ceiling,
  // so it may sit over desks, tables or walls without being flagged.
  T({ id: 'ceiling-light', label: 'Ceiling light', category: 'Electrical', type: 'light', width: 16, depth: 16, color: '#facc15', isWorkstation: false, seats: 0, access: 'none', deskType: '', overlapsAllowed: true }),
  T({ id: 'plant', label: 'Plant', category: 'Decor', type: 'plant', width: 18, depth: 18, color: '#7fb77e', isWorkstation: false, seats: 0, access: 'none', deskType: '' }),
];

/** Pseudo-templates for architecture objects created by tools rather than as furniture. */
export const ARCHITECTURE_ITEMS = [
  { id: 'door-36', label: 'Door 36"', kind: 'door' as const, width: 36 },
  { id: 'door-32', label: 'Door 32"', kind: 'door' as const, width: 32 },
  { id: 'aisle', label: 'Walking aisle zone', kind: 'aisle' as const, width: 120 },
];
