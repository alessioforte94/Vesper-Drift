'use strict';

const dockReinforcements = [
  [5.5, 'drift', 81, 132, 192, 154, 104, 207],
  [10, 'dive', 64, 197, 149, 73, 179, 120],
  [15, 'skimmer', 201, 69, 184, 82, 145, 75],
  [24, 'drift', 72, 131, 195, 117, 204, 148],
  [29, 'welder', 71, 199, 110, 178, 92, 207],
  [35.2, 'skimmer', 190, 64, 157, 73, 207, 151],
  [40, 'welder', 74, 186, 128, 203, 87, 143],
  [46.5, 'welder', 87, 172, 206, 75, 141, 181],
  [53.8, 'drift', 195, 69, 110, 169, 75, 207],
  [59.4, 'wraith', 72, 198, 129, 199, 86, 157],
  [65.2, 'welder', 189, 73, 111, 206, 173, 82],
  [71.4, 'wraith', 197, 66, 104, 164, 82, 188],
  [76.6, 'guard', 92, 176, 128, 209, 113, 160]
];

const cantiere = {
  backdrop: 'cantiere-marea',
  bossAt: 85,
  zones: [
    { start: 0, name: 'Banchine esterne', faction: 'patrol' },
    { start: 27, name: 'Officine allagate', faction: 'works' },
    { start: 55, name: 'Bacino profondo', faction: 'guard' }
  ],
  gates: [
    { start: 3, kind: 'sluice', from: 177, to: 93, shiftAt: 4.2, shiftFor: 3.8, halfGap: 44 },
    { start: 18, kind: 'clamp', from: 91, to: 174, shiftAt: 3.8, shiftFor: 4.1, halfGap: 42 },
    { start: 64, kind: 'sluice', from: 161, to: 104, shiftAt: 4, shiftFor: 4.8, halfGap: 43 }
  ],
  hazards: [
    { at: 28, kind: 'cargo', phase: 0 },
    { at: 34, kind: 'vent', phase: .4 },
    { at: 39, kind: 'cargo', phase: 1.8 },
    { at: 45, kind: 'vent', phase: 1.9 },
    { at: 52, kind: 'vent', phase: .2 },
    { at: 59, kind: 'cargo', phase: 2.8 },
    { at: 69, kind: 'vent', phase: 1.3 }
  ],
  events: [
    { at: 1.1, role: 'drift', y: 170 },
    { at: 1.8, role: 'drift', y: 187 },
    { at: 3.1, pickup: 'shield', y: 172 },
    { at: 11.4, role: 'turret', y: 104 },
    { at: 12.6, role: 'drift', y: 91 },
    { at: 14.2, pickup: 'repair', y: 110 },
    { at: 16.4, role: 'carrier', y: 103, drop: 'bomb', transport: true },
    { at: 19.3, role: 'skimmer', y: 75 },
    { at: 20.25, role: 'dive', y: 112 },
    { at: 21.3, role: 'drift', y: 153 },
    { at: 22.4, role: 'skimmer', y: 208 },
    { at: 23.45, role: 'dive', y: 161 },
    { at: 24.5, role: 'drift', y: 182 },
    { at: 26.8, role: 'turret', y: 169 },
    { at: 27.8, role: 'skimmer', y: 209 },
    { at: 31, role: 'welder', y: 76 },
    { at: 32, role: 'welder', y: 172 },
    { at: 34, role: 'forge', y: 117 },
    { at: 35, pickup: 'shield', y: 85 },
    { at: 36.2, role: 'drift', y: 188 },
    { at: 37, role: 'drift', y: 151 },
    { at: 38.5, pickup: 'wave', y: 77 },
    { at: 40, role: 'welder', y: 85 },
    { at: 41.4, role: 'forge', y: 187 },
    { at: 44, role: 'welder', y: 129 },
    { at: 45.3, role: 'welder', y: 78 },
    { at: 47.6, role: 'carrier', y: 169, drop: 'ray' },
    { at: 51, role: 'forge', y: 81 },
    { at: 52.3, role: 'skimmer', y: 197 },
    { at: 53.1, role: 'skimmer', y: 65 },
    { at: 54, pickup: 'repair', y: 129 },
    { at: 56, role: 'wraith', y: 72 },
    { at: 57, role: 'wraith', y: 201 },
    { at: 58, pickup: 'repair', y: 90 },
    { at: 59, role: 'guard', y: 168 },
    { at: 61, role: 'drift', y: 97 },
    { at: 62, role: 'drift', y: 117 },
    { at: 63, pickup: 'ion', y: 168 },
    { at: 64.8, role: 'guard', y: 95 },
    { at: 66.5, role: 'wraith', y: 192 },
    { at: 68, role: 'wraith', y: 82 },
    { at: 70, role: 'guard', y: 125 },
    { at: 72, role: 'wraith', y: 188 },
    { at: 73, role: 'wraith', y: 69 },
    { at: 74, pickup: 'repair', y: 141 },
    { at: 75.5, pickup: 'shield', y: 124 },
    { at: 77.5, pickup: 'missile', y: 169 }
  ].concat([
    { at: 13.2, pickup: 'seeker', y: 176 },
    { at: 42, pickup: 'burst', y: 144 },
    { at: 56.8, pickup: 'ricochet', y: 171 }
  ], dockReinforcements.flatMap(([at, role, ...lanes]) => lanes.map((y, i) => ({
    at: at + i * .72, role, y
  })))).sort((a, b) => a.at - b.at)
};
