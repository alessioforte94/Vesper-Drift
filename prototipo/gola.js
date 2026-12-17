'use strict';

const gola = {
  bossAt: 87,
  sectors: [
    { start: 0, name: 'Ingresso del canyon', backdrop: 'gola' },
    { start: 24, name: 'Stretto delle raffinerie', backdrop: 'gola-raffinerie' },
    { start: 52, name: 'Crocevia minerario', backdrop: 'gola-crocevia' },
    { start: 77, name: 'Verso la Sentinella', backdrop: 'gola-crocevia' }
  ],
  formations: [
    { at: 2, role: 'drift', gap: .85, lanes: [134, 111, 157, 125] },
    { at: 5.2, role: 'drift', gap: .66, lanes: [191, 170, 148] },
    { at: 8, role: 'drift', gap: .65, lanes: [82, 174, 76, 182, 87] },
    { at: 15, role: 'dive', gap: 1.05, lanes: [62, 203, 87, 181] },
    { at: 18.5, role: 'skimmer', gap: .85, lanes: [69, 207, 63] },
    { at: 22, role: 'drift', gap: .54, lanes: [185, 164, 143, 122, 102] },
    { at: 25, role: 'turret', gap: 1.2, lanes: [78, 186] },
    { at: 29, role: 'skimmer', gap: .84, lanes: [62, 210, 62, 210] },
    { at: 32, role: 'drift', gap: .54, lanes: [91, 126, 160, 194] },
    { at: 36, role: 'dive', gap: .8, lanes: [204, 74, 193, 81] },
    { at: 40, role: 'turret', gap: .3, lanes: [85, 193] },
    { at: 41, role: 'drift', gap: .62, lanes: [136, 155, 117, 153] },
    { at: 46, role: 'skimmer', gap: .9, lanes: [62, 212, 66] },
    { at: 48.5, role: 'dive', gap: .75, lanes: [188, 69, 135] },
    { at: 52, role: 'carrier', gap: 2, lanes: [100, 177], drops: ['wave', 'swarm'] },
    { at: 54, role: 'drift', gap: .72, lanes: [70, 199, 144, 191] },
    { at: 56.8, role: 'turret', gap: .8, lanes: [105, 175] },
    { at: 59, role: 'skimmer', gap: .68, lanes: [209, 60, 211, 59] },
    { at: 63, role: 'turret', gap: .55, lanes: [84, 184, 128] },
    { at: 66, role: 'dive', gap: .76, lanes: [181, 79, 205, 59] },
    { at: 68, role: 'drift', gap: .55, lanes: [87, 146, 205] },
    { at: 71, role: 'carrier', gap: 1.65, lanes: [92, 176], drops: ['bomb', 'missile'] },
    { at: 72, role: 'drift', gap: .65, lanes: [172, 137, 101, 69] },
    { at: 76, role: 'skimmer', gap: .5, lanes: [57, 211, 72, 198] },
    { at: 79, role: 'dive', gap: .55, lanes: [204, 74, 175] }
  ],
  supplies: [
    { at: 2.8, pickup: 'double', y: 81 },
    { at: 11, pickup: 'shield', y: 190 },
    { at: 5.5, pickup: 'seeker', y: 113, briefing: true },
    { at: 12, pickup: 'burst', y: 156, briefing: true },
    { at: 19, pickup: 'fan', y: 109 },
    { at: 21, pickup: 'ricochet', y: 128, briefing: true },
    { at: 27, pickup: 'ray', y: 207 },
    { at: 35, pickup: 'repair', y: 72 },
    { at: 43, pickup: 'ion', y: 177 },
    { at: 46.5, pickup: 'burst', y: 119 },
    { at: 55, pickup: 'seeker', y: 161 },
    { at: 50.5, pickup: 'life', y: 117 },
    { at: 59, pickup: 'rate', y: 208 },
    { at: 68, pickup: 'double', y: 74 },
    { at: 72.8, pickup: 'ricochet', y: 205 },
    { at: 77, pickup: 'shield', y: 163 },
    { at: 82, pickup: 'wave', y: 105 }
  ]
};

const opening = gola.formations.flatMap(({ at, role, gap, lanes, drops }) => lanes.map((y, i) => ({
  at: at + i * gap, role, y, drop: drops?.[i]
}))).concat(gola.supplies).sort((a, b) => a.at - b.at);
