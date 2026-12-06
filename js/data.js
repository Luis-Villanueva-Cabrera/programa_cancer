/* ============================================================
   DATOS: Programa Nacional de Lucha Contra el Cáncer - Bolivia
   Fuente: Base_cancer_2016_2025.xlsx (hojas "NIÑEZ Y ADOLECENCIA" y "ADULTOS")
   Periodo: 2016 - 2025
   ============================================================ */

const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

const DEPARTMENTS = [
  "SANTA CRUZ", "LA PAZ", "COCHABAMBA", "CHUQUISACA",
  "TARIJA", "ORURO", "POTOSI", "BENI", "PANDO"
];

const DEPT_LABELS = {
  "SANTA CRUZ": "Santa Cruz",
  "LA PAZ": "La Paz",
  "COCHABAMBA": "Cochabamba",
  "CHUQUISACA": "Chuquisaca",
  "TARIJA": "Tarija",
  "ORURO": "Oruro",
  "POTOSI": "Potosí",
  "BENI": "Beni",
  "PANDO": "Pando"
};

/* ---------------------------- NIÑEZ Y ADOLESCENCIA (0 a 15 años) ---------------------------- */
const NINEZ = {
  // Casos nuevos totales 2016-2025 por departamento y sexo
  deptSex: {
    "SANTA CRUZ":  { F: 696, M: 859, T: 1555 },
    "LA PAZ":      { F: 715, M: 734, T: 1449 },
    "COCHABAMBA":  { F: 412, M: 516, T: 928 },
    "CHUQUISACA":  { F: 104, M: 80,  T: 184 },
    "TARIJA":      { F: 60,  M: 39,  T: 99 },
    "POTOSI":      { F: 40,  M: 43,  T: 83 },
    "BENI":        { F: 27,  M: 31,  T: 58 },
    "ORURO":       { F: 18,  M: 20,  T: 38 },
    "PANDO":       { F: 7,   M: 10,  T: 17 }
  },

  // Casos nuevos por departamento y año (2016-2025)
  deptYear: {
    "SANTA CRUZ":  [194, 228, 168, 166, 122, 133, 144, 119, 140, 141],
    "LA PAZ":      [165, 151, 126, 171, 126, 138, 113, 117, 138, 204],
    "COCHABAMBA":  [34,  55,  47,  71,  100, 57,  220, 102, 136, 106],
    "CHUQUISACA":  [7,   16,  13,  45,  14,  20,  17,  19,  25,  8],
    "TARIJA":      [0,   10,  2,   17,  23,  11,  15,  9,   6,   6],
    "POTOSI":      [2,   7,   4,   23,  9,   7,   12,  7,   7,   5],
    "BENI":        [3,   3,   3,   10,  4,   6,   11,  4,   11,  3],
    "ORURO":       [3,   2,   1,   2,   10,  7,   3,   2,   2,   6],
    "PANDO":       [0,   2,   0,   3,   0,   1,   4,   3,   3,   1]
  },

  // Casos nuevos por subsector de salud y año
  subsectorYear: {
    "PUBLICO":           [309, 376, 322, 428, 390, 311, 487, 340, 420, 434],
    "SEGURIDAD SOCIAL":  [90,  95,  30,  74,  17,  27,  33,  33,  32,  30],
    "PRIVADO":           [9,   3,   12,  6,   1,   42,  19,  9,   16,  16]
  },

  // Casos nuevos por grupo etario y sexo (total periodo)
  ageSex: {
    "0 a 4":   { F: 740, M: 842, T: 1582 },
    "5 a 9":   { F: 621, M: 643, T: 1264 },
    "10 a 15": { F: 708, M: 857, T: 1565 }
  },

  // Casos nuevos por diagnóstico / sitio primario y año
  diagYear: {
    "LEUCEMIA":                      [141, 208, 161, 155, 103, 140, 194, 174, 208, 212],
    "LINFOMA":                       [54,  41,  38,  36,  32,  37,  30,  36,  66,  65],
    "TUMORES SISTEMA NERVIOSO CENTRAL": [26, 18, 23, 23, 21, 41, 50, 38, 61, 34],
    "OSTEOSARCOMA":                  [31,  21,  38,  43,  18,  23,  26,  19,  25,  31],
    "SARCOMA DE PARTES BLANDAS":     [24,  25,  17,  14,  21,  22,  15,  25,  22,  34],
    "CARCINOMA (TIROIDES, PIEL)":    [18,  15,  15,  15,  32,  12,  9,   12,  23,  23],
    "RETINOBLASTOMA":                [16,  12,  11,  18,  18,  11,  12,  10,  12,  10],
    "HEPATOBLASTOMA":                [12,  14,  13,  20,  7,   5,   13,  4,   8,   6],
    "TUMOR DE CÉLULAS GERMINALES":   [8,   12,  9,   18,  11,  9,   9,   6,   7,   8],
    "TUMOR DE WILMS":                [9,   17,  12,  16,  7,   8,   6,   6,   7,   4],
    "OTROS DIAGNÓSTICOS":            [69,  91,  27,  150, 138, 72,  175, 52,  29,  53]
  },

  // Casos fallecidos por departamento y año
  deathDeptYear: {
    "SANTA CRUZ":  [46, 44, 54, 65, 42, 56, 73, 35, 40, 44],
    "LA PAZ":      [29, 27, 19, 37, 15, 20, 16, 8,  16, 29],
    "COCHABAMBA":  [6,  9,  14, 22, 10, 36, 37, 31, 30, 22],
    "CHUQUISACA":  [3,  2,  3,  2,  1,  11, 4,  6,  7,  3],
    "TARIJA":      [0,  1,  1,  5,  0,  7,  6,  3,  4,  5],
    "BENI":        [2,  1,  0,  4,  0,  3,  2,  3,  2,  2],
    "ORURO":       [1,  0,  0,  2,  1,  2,  3,  3,  2,  4],
    "POTOSI":      [0,  0,  0,  2,  0,  1,  1,  1,  2,  2],
    "PANDO":       [0,  0,  0,  0,  0,  0,  0,  1,  2,  2]
  },

  // Casos fallecidos por diagnóstico y sexo (total periodo)
  deathDiagSex: {
    "LEUCEMIA":                  { F: 256, M: 265, T: 521 },
    "LINFOMA":                   { F: 36,  M: 49,  T: 85 },
    "TUMORES SISTEMA NERVIOSO CENTRAL": { F: 10, M: 12, T: 22 },
    "RETINOBLASTOMA":            { F: 12,  M: 11,  T: 23 },
    "HEPATOBLASTOMA":            { F: 22,  M: 38,  T: 60 },
    "TUMOR DE WILMS":            { F: 11,  M: 16,  T: 27 },
    "SARCOMA DE PARTES BLANDAS": { F: 36,  M: 26,  T: 62 },
    "SARCOMA ÓSEO":              { F: 12,  M: 9,   T: 21 },
    "OSTEOSARCOMA":              { F: 24,  M: 22,  T: 46 },
    "RABDOMIOSARCOMA":           { F: 5,   M: 11,  T: 16 },
    "NEUROBLASTOMA":             { F: 4,   M: 9,   T: 13 }
  }
};

/* ---------------------------------- ADULTOS (16 años en adelante) --------------------------------- */
const ADULTOS = {
  // Casos nuevos totales 2016-2025 por departamento y sexo
  deptSex: {
    "SANTA CRUZ":  { F: 21165, M: 11851, T: 33016 },
    "LA PAZ":      { F: 20160, M: 11247, T: 31407 },
    "COCHABAMBA":  { F: 13272, M: 9220,  T: 22492 },
    "CHUQUISACA":  { F: 3999,  M: 2267,  T: 6266 },
    "TARIJA":      { F: 2719,  M: 1427,  T: 4146 },
    "ORURO":       { F: 1659,  M: 878,   T: 2537 },
    "POTOSI":      { F: 1237,  M: 733,   T: 1970 },
    "BENI":        { F: 863,   M: 461,   T: 1324 },
    "PANDO":       { F: 231,   M: 128,   T: 359 }
  },

  // Casos nuevos por departamento, año y sexo
  deptYearSex: {
    "SANTA CRUZ":  { F: [2111, 2125, 1938, 2209, 1371, 2084, 1972, 1999, 2297, 2315], M: [1139, 1229, 1301, 1279, 845,  1160, 1219, 1219, 1602, 1602] },
    "LA PAZ":      { F: [2333, 2380, 1974, 2549, 1818, 2107, 1887, 1753, 1950, 2545], M: [1116, 1187, 891,  1158, 946,  1013, 900,  800,  1050, 1050] },
    "COCHABAMBA":  { F: [932,  1046, 1130, 1761, 949,  1383, 1519, 1980, 1639, 1637], M: [527,  626,  680,  1018, 385,  800,  880,  1094, 1253, 1253] },
    "CHUQUISACA":  { F: [339,  349,  503,  326,  390,  592,  419,  398,  357,  407],  M: [203,  191,  252,  160,  209,  289,  225,  167,  245,  245] },
    "TARIJA":      { F: [160,  133,  100,  240,  280,  339,  509,  301,  284,  320],  M: [96,   91,   48,   113,  162,  148,  251,  131,  220,  220] },
    "ORURO":       { F: [94,   86,   78,   207,  134,  262,  140,  194,  223,  298],  M: [60,   65,   64,   77,   45,   136,  72,   98,   102,  102] },
    "POTOSI":      { F: [1,    20,   19,   198,  156,  120,  151,  225,  157,  212],  M: [0,    31,   11,   85,   59,   59,   98,   124,  122,  122] },
    "BENI":        { F: [53,   50,   57,   172,  88,   107,  109,  72,   60,   78],   M: [23,   27,   36,   76,   30,   70,   73,   37,   53,   53] },
    "PANDO":       { F: [10,   18,   17,   44,   20,   36,   26,   22,   22,   23],   M: [6,    9,    4,    14,   10,   11,   16,   15,   18,   18] }
  },

  // Total nacional de casos nuevos por año (coincide con tabla de subsector/sitio primario)
  yearTotalsNew: [9203, 9663, 9103, 11686, 7897, 10716, 10466, 10629, 11654, 12500],

  // Casos nuevos por subsector de salud y año
  subsectorYear: {
    "PUBLICO":          [5689, 5686, 5399, 6366, 6027, 7085, 7470, 7563, 9532,  10475],
    "SEGURIDAD SOCIAL": [2731, 3125, 3031, 4255, 1355, 2822, 2178, 2260, 1456,  1492],
    "PRIVADO":          [783,  852,  673,  1065, 515,  809,  818,  806,  666,   533]
  },

  // Casos nuevos por grupo etario y sexo (total periodo)
  ageSex: {
    "16 - 19": { F: 405,   M: 900,   T: 1305 },
    "20 - 29": { F: 3167,  M: 2056,  T: 5223 },
    "30 - 39": { F: 7955,  M: 2896,  T: 10851 },
    "40 - 49": { F: 10565, M: 5370,  T: 15935 },
    "50 - 59": { F: 11102, M: 8331,  T: 19433 },
    "60 - 69": { F: 15900, M: 9223,  T: 25123 },
    "70 y más": { F: 16211, M: 9436, T: 25647 }
  },

  // Casos nuevos por sitio primario (tipo de cáncer) y año
  siteYear: {
    "CÉRVIX":              [1403, 1508, 1454, 1923, 1552, 1729, 1882, 1964, 2145, 2405],
    "MAMA":                [1071, 1131, 1116, 1198, 1051, 1018, 842,  627,  1000, 1330],
    "PRÓSTATA":            [543,  593,  617,  816,  401,  596,  538,  527,  676,  710],
    "PIEL":                [913,  871,  900,  797,  668,  741,  568,  659,  732,  1010],
    "ESTÓMAGO":            [464,  519,  493,  551,  297,  467,  507,  440,  700,  712],
    "PULMÓN":              [410,  381,  440,  523,  417,  501,  621,  465,  535,  620],
    "COLON":               [352,  387,  353,  445,  177,  397,  462,  417,  498,  621],
    "LEUCEMIA":            [315,  367,  378,  278,  357,  80,   480,  407,  499,  885],
    "LINFOMA":             [346,  448,  342,  388,  247,  402,  362,  332,  502,  604],
    "HÍGADO":              [271,  286,  300,  305,  289,  351,  360,  375,  391,  460],
    "VESÍCULA BILIAR":     [337,  338,  306,  370,  245,  318,  291,  246,  312,  330],
    "TIROIDES":            [241,  248,  265,  289,  159,  288,  344,  350,  301,  364],
    "OVARIO":              [191,  192,  172,  278,  210,  209,  245,  256,  170,  300],
    "OTRAS LOCALIZACIONES": [2346, 2394, 1967, 3525, 1827, 3619, 2964, 3564, 3193, 2149]
  },

  // Casos fallecidos (mortalidad) por departamento y año
  deathDeptYear: {
    "SANTA CRUZ":  [1302, 1169, 1154, 1178, 237,  1324, 1407, 1240, 1197, 1407],
    "LA PAZ":      [1180, 1124, 958,  1175, 362,  1126, 1329, 1135, 1172, 1322],
    "COCHABAMBA":  [589,  709,  805,  1245, 238,  932,  928,  495,  663,  884],
    "CHUQUISACA":  [148,  133,  213,  153,  102,  224,  286,  199,  360,  370],
    "TARIJA":      [53,   39,   23,   168,  49,   139,  295,  311,  256,  261],
    "ORURO":       [37,   1,    34,   167,  11,   258,  133,  145,  275,  285],
    "BENI":        [16,   12,   16,   14,   15,   97,   105,  143,  104,  114],
    "POTOSI":      [1,    13,   3,    25,   17,   54,   65,   109,  120,  130],
    "PANDO":       [3,    6,    0,    3,    5,    10,   1,    1,    16,   18]
  },

  // Casos fallecidos por sitio primario y sexo (total periodo)
  deathSiteSex: {
    "CÉRVIX":              { F: 3706, M: 0,    T: 3706 },
    "MAMA":                { F: 2171, M: 0,    T: 2171 },
    "PIEL":                { F: 701,  M: 553,  T: 1254 },
    "PRÓSTATA":            { F: 0,    M: 2145, T: 2145 },
    "ESTÓMAGO":            { F: 1580, M: 1718, T: 3298 },
    "PULMÓN":              { F: 1525, M: 1297, T: 2822 },
    "COLON":               { F: 898,  M: 915,  T: 1813 },
    "LEUCEMIA":            { F: 874,  M: 789,  T: 1663 },
    "LINFOMA":             { F: 880,  M: 875,  T: 1755 },
    "HÍGADO":              { F: 1155, M: 886,  T: 2041 },
    "VESÍCULA BILIAR":     { F: 1439, M: 839,  T: 2278 },
    "TIROIDES":            { F: 364,  M: 199,  T: 563 },
    "OVARIO":              { F: 711,  M: 0,    T: 711 },
    "OTRAS LOCALIZACIONES": { F: 5129, M: 5001, T: 10130 }
  }
};

/* Nombre del departamento tal como aparece en el GeoJSON (vendor/geo/bolivia-departamentos.geojson) */
const GEO_NAME_MAP = {
  "SANTA CRUZ": "Santa Cruz",
  "LA PAZ": "La Paz",
  "COCHABAMBA": "Cochabamba",
  "CHUQUISACA": "Chuquisaca",
  "TARIJA": "Tarija",
  "ORURO": "Oruro",
  "POTOSI": "Potosí",
  "BENI": "El Beni",
  "PANDO": "Pando"
};

/* Paleta de color del dashboard */
const PALETTE = {
  teal:   "#0d9488",
  tealLt: "#5eead4",
  blue:   "#04685a",
  blueLt: "#5eb8a8",
  indigo: "#4338ca",
  amber:  "#f59e0b",
  red:    "#dc2626",
  redLt:  "#fca5a5",
  gray:   "#64748b",
  female: "#ec4899",
  male:   "#0ea5e9",
  series: ["#0d9488", "#04685a", "#f59e0b", "#4338ca", "#ec4899", "#0ea5e9", "#dc2626", "#64748b", "#16a34a", "#9333ea", "#ca8a04", "#0891b2", "#be123c", "#65a30d"]
};
