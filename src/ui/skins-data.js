// Skin catalog data for the replica's skin picker + shop Skins tab.
// Curated subset of the real agma.io catalog (images fetched from
// https://agma.io/skins/<id>_lo.png). Category split is a best-effort
// mapping — the real per-skin names/tabs come from a server call
// (skins.php) that is behind Turnstile, so names are placeholders.
// Solid colors are the real agma "Free" defaults.
export const COLOR_SKINS = [
  { id: 'c_blue', name: 'Blue', color: '#64c9ff' },
  { id: 'c_red', name: 'Red', color: '#f44336' },
  { id: 'c_green', name: 'Green', color: '#4caf50' },
  { id: 'c_orange', name: 'Orange', color: '#ff8a00' },
  { id: 'c_purple', name: 'Purple', color: '#bc80ff' },
  { id: 'c_pink', name: 'Pink', color: '#ff6d8d' },
  { id: 'c_teal', name: 'Teal', color: '#73ffd0' },
  { id: 'c_yellow', name: 'Yellow', color: '#ffd668' },
];

// Classic low-id skins (0–39): the originals everyone starts with.
const FREE_IDS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
  10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
  20, 21, 22, 23, 25, 26, 27, 28, 29, 30,
  31, 32, 33, 34, 35, 36, 37, 38, 39,
];

// Later low-id skins (40–60): level-unlock rewards.
const LEVEL_IDS = [
  40, 41, 42, 43, 44, 45, 46, 47, 48, 49,
  50, 51, 52, 53, 54, 55, 56, 57, 58, 59,
  60,
];

// Popular 1317–1420 range: coin-shop skins.
const BUY_IDS = [
  1317, 1318, 1319, 1320, 1321, 1322, 1323, 1324, 1325, 1326,
  1327, 1328, 1329, 1330, 1331, 1332, 1333, 1334, 1335, 1336,
  1337, 1338, 1339, 1340, 1342, 1343, 1344, 1345, 1346, 1348,
  1349, 1350, 1351, 1352, 1353, 1354, 1355, 1356, 1357, 1358,
  1359, 1360, 1361, 1362, 1363, 1364, 1365, 1366, 1367, 1368,
  1369, 1370, 1371, 1372, 1373, 1374, 1375, 1376, 1377, 1378,
  1379, 1380, 1381, 1382, 1383, 1384, 1385, 1386, 1387, 1388,
  1389, 1390, 1391, 1392, 1393, 1394, 1395, 1396, 1397, 1398,
  1399, 1400, 1401, 1402, 1403, 1404, 1405, 1406, 1407, 1408,
  1409, 1410, 1411, 1412, 1413, 1414, 1415, 1416, 1417, 1418,
  1419, 1420,
];

// High-id 10000–10039 range: newest releases, gold-member exclusives.
const GOLD_IDS = [
  10000, 10001, 10002, 10003, 10004, 10005, 10006, 10007, 10008, 10009,
  10010, 10011, 10012, 10013, 10014, 10015, 10016, 10017, 10018, 10019,
  10020, 10021, 10022, 10023, 10024, 10025, 10026, 10027, 10028, 10029,
  10030, 10031, 10032, 10033, 10034, 10035, 10036, 10037, 10038, 10039,
];

const skin = (id) => ({ id, name: `Skin ${id}`, img: `/skins/${id}_lo.png` });

export const SKIN_CATALOG = {
  free: [...COLOR_SKINS, ...FREE_IDS.map(skin)],
  level: LEVEL_IDS.map(skin),
  buy: BUY_IDS.map(skin),
  gold: GOLD_IDS.map(skin),
  custom: [], // user-uploaded skins; rendered as an upload tile by the menu
};

// Shop "object" icons (Anti-Freeze, Anti-Recombine, etc.) fetched from
// https://agma.io/skins/objects/<n>.png. Real object names are also
// server-provided, so names are placeholders.
const OBJECT_IDS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  21, 23, 30,
];

export const SHOP_OBJECTS = OBJECT_IDS.map((n) => ({
  id: n,
  name: `Object ${n}`,
  img: `/skins/objects/${n}.png`,
}));
