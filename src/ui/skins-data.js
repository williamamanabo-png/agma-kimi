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

// Wearables catalog for the shop Wearables tab. Images fetched from
// https://agma.io/skins/wearables/<id>_lo.png; names verified against the
// live agma DOM where available (37/38/57/58), the rest inferred from the
// artwork. Ids 18 and 76–79 don't exist on the live CDN (404).
const WEARABLE_NAMES = {
  1: 'Santa Hat',
  2: 'Traffic Cone',
  3: 'Black Pearl',
  4: 'Blue Crown',
  5: 'Royal Crown',
  6: 'Golden Crown',
  7: 'Emerald Crown',
  8: 'Ice Crown',
  9: 'Frog Eyes',
  10: 'Googly Eyes',
  11: 'Sunglasses',
  12: 'Star Earrings',
  13: 'Devil Horns',
  14: 'White Hair',
  15: 'Blue Hair',
  16: 'Star Orbit',
  17: 'Black Spikes',
  19: 'Cigarette',
  20: 'Hip Hop Cap',
  21: 'Battle Axe',
  22: 'Katana',
  23: 'Witch Hat',
  24: 'Viking Helmet',
  25: 'Pink Bowler Hat',
  26: 'Gold Chain',
  27: 'Hipster Glasses',
  28: 'Orange Fedora',
  29: 'Blue Headphones',
  30: 'Ice Tiara',
  31: 'Crystal Tiara',
  32: 'Sapphire Staff',
  33: 'Spider Crown',
  34: 'Eye Patch',
  35: 'Rainbow Scarf',
  36: 'Graduation Cap',
  37: 'Angel Halo',
  38: 'Angel Wings',
  39: 'Ninja Mask',
  40: 'Pirate Hat',
  41: 'Antlers',
  42: 'Ice Aura',
  43: 'Pink Party Hat',
  44: 'Red Party Hat',
  45: 'Blue Party Hat',
  46: 'Dark Wizard Hat',
  47: 'Scythe',
  48: 'Bone Spikes',
  49: 'Frost Crown',
  50: 'Blue Santa Hat',
  51: 'Dragon Wings',
  52: 'Blue Beads',
  53: 'Dark Aura',
  54: 'Police Badge',
  55: 'Blue Bucket Hat',
  56: 'Sheriff Badge',
  57: 'Corona Face Mask',
  58: 'Cute Eyes',
  59: 'Heart Eyes',
  60: 'Angry Eyes',
  61: 'Sakura Petals',
  62: 'Imp Horns',
  63: 'Turtle Shell',
  64: 'Turtle Shell Blue',
  65: 'Turtle Shell Forest',
  66: 'Turtle Shell Lime',
  67: 'Turtle Shell Teal',
  68: 'Cowboy Hat',
  69: 'Visor Cap',
  70: 'Feather Boa',
  71: 'Santa Beard',
  72: 'Purple Bow',
  73: 'Blue Imp Horns',
  74: 'Witch Hat Deluxe',
  75: 'Green Fedora',
};

// Plausible varied coin prices in the real ~5k–30k wearables range,
// hand-tuned so similar items group together (crowns pricey, eyes cheap).
const WEARABLE_PRICES = {
  1: 12000, 2: 6000, 3: 14000, 4: 22000, 5: 25000, 6: 28000, 7: 26000,
  8: 24000, 9: 8000, 10: 5000, 11: 9000, 12: 11000, 13: 15000, 14: 10000,
  15: 10000, 16: 13000, 17: 16000, 19: 5000, 20: 8000, 21: 18000,
  22: 19000, 23: 14000, 24: 16000, 25: 9000, 26: 21000, 27: 8000,
  28: 9000, 29: 12000, 30: 23000, 31: 23000, 32: 17000, 33: 20000,
  34: 7000, 35: 11000, 36: 10000, 37: 25000, 38: 29000, 39: 9000,
  40: 13000, 41: 12000, 42: 27000, 43: 6000, 44: 6000, 45: 6000,
  46: 15000, 47: 18000, 48: 14000, 49: 24000, 50: 13000, 51: 28000,
  52: 8000, 53: 26000, 54: 10000, 55: 8000, 56: 10000, 57: 6000,
  58: 9000, 59: 9000, 60: 9000, 61: 11000, 62: 10000, 63: 17000,
  64: 17000, 65: 17000, 66: 17000, 67: 17000, 68: 12000, 69: 7000,
  70: 13000, 71: 8000, 72: 7000, 73: 10000, 74: 22000, 75: 9000,
};

const WEARABLE_IDS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  11, 12, 13, 14, 15, 16, 17, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
  32, 33, 34, 35, 36, 37, 38, 39, 40, 41,
  42, 43, 44, 45, 46, 47, 48, 49, 50, 51,
  52, 53, 54, 55, 56, 57, 58, 59, 60, 61,
  62, 63, 64, 65, 66, 67, 68, 69, 70, 71,
  72, 73, 74, 75,
];

export const WEARABLES = WEARABLE_IDS.map((id) => ({
  id,
  name: WEARABLE_NAMES[id] ?? `Wearable ${id}`,
  img: `/wearables/${id}_lo.png`,
  price: WEARABLE_PRICES[id] ?? 10000,
}));
