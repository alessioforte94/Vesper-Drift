'use strict';

const cintura = {
  backdrop: 'cintura-vetro',
  bossAt: 82,
  sectors: [
    { start: 0, name: 'Gallerie di cristallo', backdrop: 'cintura-vetro' },
    { start: 26, name: 'Nidi di vetro', backdrop: 'cintura-nidi' },
    { start: 54, name: 'Profondità della cintura', backdrop: 'cintura-nidi' },
    { start: 77, name: 'Antro della Serpe', backdrop: 'cintura-antro' }
  ],
  events: [
    { at: 1, role: 'viper', y: 81 }, { at: 2, role: 'viper', y: 177 },
    { at: 3.5, role: 'viper', y: 126 }, { at: 5, pickup: 'shield', y: 170 },
    { at: 7, role: 'scale', y: 173 }, { at: 9, role: 'scale', y: 83 },
    { at: 10, role: 'viper', y: 198 }, { at: 12, pickup: 'fan', y: 97 },
    { at: 14, role: 'viper', y: 93 }, { at: 15, role: 'viper', y: 189 },
    { at: 16.8, role: 'scale', y: 130 }, { at: 18.3, role: 'viper', y: 72 },
    { at: 19.5, pickup: 'repair', y: 131 }, { at: 21, role: 'scale', y: 187 },
    { at: 23, role: 'viper', y: 107 }, { at: 24.4, role: 'scale', y: 76 },
    { at: 25.8, role: 'viper', y: 203 }, { at: 27, pickup: 'ray', y: 87 },
    { at: 29, role: 'viper', y: 71 }, { at: 29.8, role: 'viper', y: 108 },
    { at: 31, role: 'viper', y: 156 }, { at: 32, role: 'scale', y: 201 },
    { at: 34, pickup: 'missile', y: 175 },
    { at: 36.2, role: 'scale', y: 78 }, { at: 37, role: 'scale', y: 192 },
    { at: 39, role: 'viper', y: 90 }, { at: 40.1, role: 'viper', y: 200 },
    { at: 41.3, role: 'viper', y: 114 },
    { at: 43.8, pickup: 'shield', y: 83 },
    { at: 45.2, role: 'scale', y: 108 }, { at: 47, role: 'viper', y: 185 },
    { at: 47.8, role: 'viper', y: 136 }, { at: 49, role: 'scale', y: 203 },
    { at: 52.3, pickup: 'repair', y: 156 },
    { at: 55, role: 'scale', y: 74 }, { at: 56.4, role: 'scale', y: 204 },
    { at: 58, role: 'viper', y: 85 }, { at: 59, role: 'viper', y: 190 },
    { at: 60.2, role: 'viper', y: 139 }, { at: 61.6, role: 'scale', y: 151 },
    { at: 63.6, pickup: 'ion', y: 91 },
    { at: 66.2, role: 'scale', y: 99 }, { at: 67.7, role: 'viper', y: 214 },
    { at: 68.6, role: 'viper', y: 70 }, { at: 70.7, role: 'scale', y: 186 },
    { at: 72.1, role: 'viper', y: 104 }, { at: 73, role: 'viper', y: 193 },
    { at: 75.4, pickup: 'repair', y: 106 }, { at: 77.3, pickup: 'shield', y: 178 }
  ]
};
