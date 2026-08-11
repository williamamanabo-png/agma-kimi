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
  custom: [],
};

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

// Wearables catalog — 92 items extracted from real tab HTML
// docs/dumps/agma_wearables_real.html + agma_wearables_catalog.md
// Order preserved from live HTML (newest first).
export const WEARABLES = [
  { id: 139, name: 'Chick Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/139_lo.png?v=9', imgOrig: 'wearables/139_lo.png?v=9', toggle: '139, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 125, name: 'Cracked Egg Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/125_lo.png?v=9', imgOrig: 'wearables/125_lo.png?v=9', toggle: '125, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 138, name: 'Valentines Wear', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/138_lo.png?v=9', imgOrig: 'wearables/138_lo.png?v=9', toggle: '138, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 135, name: 'Ninja Swords', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/135_lo.png?v=9', imgOrig: 'wearables/135_lo.png?v=9', toggle: '135, 0, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 134, name: 'Katana', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/134_lo.png?v=9', imgOrig: 'wearables/134_lo.png?v=9', toggle: '134, 0, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 133, name: 'Shogun', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/133_lo.png?v=9', imgOrig: 'wearables/133_lo.png?v=9', toggle: '133, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 131, name: 'H\'ween Wings', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/131_lo.png?v=9', imgOrig: 'wearables/131_lo.png?v=9', toggle: '131, 5, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 130, name: 'H\'ween Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/130_lo.png?v=9', imgOrig: 'wearables/130_lo.png?v=9', toggle: '130, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 129, name: 'H\'ween Fangs', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/129_lo.png?v=9', imgOrig: 'wearables/129_lo.png?v=9', toggle: '129, 0, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 132, name: 'H\'ween Tail', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/132_lo.png?v=9', imgOrig: 'wearables/132_lo.png?v=9', toggle: '132, 4, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 128, name: 'Hearts 3', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/128_lo.png?v=9', imgOrig: 'wearables/128_lo.png?v=9', toggle: '128, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 127, name: 'Santa Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/127_lo.png?v=9', imgOrig: 'wearables/127_lo.png?v=9', toggle: '127, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 122, name: 'Bunny Ears', price: 800000, limited: false, lockLabel: null, img: '/wearables/122_lo.png?v=9', imgOrig: 'wearables/122_lo.png?v=9', toggle: '122, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 126, name: 'Witch Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/126_lo.png?v=9', imgOrig: 'wearables/126_lo.png?v=9', toggle: '126, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 124, name: 'Easter Egg', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/124_lo.png?v=9', imgOrig: 'wearables/124_lo.png?v=9', toggle: '124, 0, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 120, name: 'Antlers', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/120_lo.png?v=9', imgOrig: 'wearables/120_lo.png?v=9', toggle: '120, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 123, name: 'Easter Basket', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/123_lo.png?v=9', imgOrig: 'wearables/123_lo.png?v=9', toggle: '123, 4, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 119, name: 'Sigil', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/119_lo.png?v=9', imgOrig: 'wearables/119_lo.png?v=9', toggle: '119, 0, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 118, name: 'Donkey Ears', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/118_lo.png?v=9', imgOrig: 'wearables/118_lo.png?v=9', toggle: '118, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 117, name: 'Axe', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/117_lo.png?v=9', imgOrig: 'wearables/117_lo.png?v=9', toggle: '117, 4, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 115, name: 'Witch\'s Broom', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/115_lo.png?v=9', imgOrig: 'wearables/115_lo.png?v=9', toggle: '115, 0, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 116, name: 'White Horns', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/116_lo.png?v=9', imgOrig: 'wearables/116_lo.png?v=9', toggle: '116, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 121, name: 'Hearts 2', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/121_lo.png?v=9', imgOrig: 'wearables/121_lo.png?v=9', toggle: '121, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 114, name: 'Hearts', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/114_lo.png?v=9', imgOrig: 'wearables/114_lo.png?v=9', toggle: '114, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 112, name: 'BanHammer', price: 1500000, limited: false, lockLabel: null, img: '/wearables/112_lo.png?v=9', imgOrig: 'wearables/112_lo.png?v=9', toggle: '112, 4, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 74, name: 'Dark Witch Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/74_lo.png?v=9', imgOrig: 'wearables/74_lo.png?v=9', toggle: '74, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 107, name: 'Santa Trooper', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/107_lo.png?v=9', imgOrig: 'wearables/107_lo.png?v=9', toggle: '107, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 110, name: 'Santas Glasses', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/110_lo.png?v=9', imgOrig: 'wearables/110_lo.png?v=9', toggle: '110, 0, 0, 3, true', divClass: 'wear-legend wearable-div' },
  { id: 75, name: 'Green Friday Hat', price: 2500000, limited: false, lockLabel: null, img: '/wearables/75_lo.png?v=9', imgOrig: 'wearables/75_lo.png?v=9', toggle: '75, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 73, name: 'Devil Horns', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/73_lo.png?v=9', imgOrig: 'wearables/73_lo.png?v=9', toggle: '73, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 109, name: 'Bunny Santa', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/109_lo.png?v=9', imgOrig: 'wearables/109_lo.png?v=9', toggle: '109, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 72, name: 'Zombie Woman Brains', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/72_lo.png?v=9', imgOrig: 'wearables/72_lo.png?v=9', toggle: '72, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 111, name: 'Elf hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/111_lo.png?v=9', imgOrig: 'wearables/111_lo.png?v=9', toggle: '111, 0, 0, 4, true', divClass: 'wear-legend wearable-div' },
  { id: 71, name: 'PantherSanta\'s Beard', price: 600000, limited: false, lockLabel: null, img: '/wearables/71_lo.png?v=9', imgOrig: 'wearables/71_lo.png?v=9', toggle: '71, 0, 0, 0, true', divClass: 'wearable-div' },
  { id: 68, name: 'Thxgiving', price: 900000, limited: false, lockLabel: null, img: '/wearables/68_lo.png?v=9', imgOrig: 'wearables/68_lo.png?v=9', toggle: '68, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 69, name: 'Captain Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/69_lo.png?v=9', imgOrig: 'wearables/69_lo.png?v=9', toggle: '69, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 57, name: 'Face Mask', price: 250000, limited: false, lockLabel: null, img: '/wearables/57_lo.png?v=9', imgOrig: 'wearables/57_lo.png?v=9', toggle: '57, 0, 0, 4, true', divClass: 'wear-common wearable-div' },
  { id: 51, name: 'Evil Wings', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/51_lo.png?v=9', imgOrig: 'wearables/51_lo.png?v=9', toggle: '51, 5, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 52, name: 'Birthday Candles', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/52_lo.png?v=9', imgOrig: 'wearables/52_lo.png?v=9', toggle: '52, 5, 0, 0, true', divClass: 'wear-legend wearable-div' },
  { id: 50, name: 'Christmas Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/50_lo.png?v=9', imgOrig: 'wearables/50_lo.png?v=9', toggle: '50, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 49, name: 'Black Crown Friday', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/49_lo.png?v=9', imgOrig: 'wearables/49_lo.png?v=9', toggle: '49, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 46, name: 'Witch Hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/46_lo.png?v=9', imgOrig: 'wearables/46_lo.png?v=9', toggle: '46, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 47, name: 'Scythe', price: 600000, limited: false, lockLabel: null, img: '/wearables/47_lo.png?v=9', imgOrig: 'wearables/47_lo.png?v=9', toggle: '47, 4, 0, 0, true', divClass: 'wearable-div' },
  { id: 48, name: 'Bones', price: 500000, limited: false, lockLabel: null, img: '/wearables/48_lo.png?v=9', imgOrig: 'wearables/48_lo.png?v=9', toggle: '48, 0, 0, 0, true', divClass: 'wearable-div' },
  { id: 31, name: 'Emperor Crown', price: 1500000, limited: false, lockLabel: null, img: '/wearables/31_lo.png?v=9', imgOrig: 'wearables/31_lo.png?v=9', toggle: '31, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 32, name: 'Emperor Sceptre', price: 1000000, limited: false, lockLabel: null, img: '/wearables/32_lo.png?v=9', imgOrig: 'wearables/32_lo.png?v=9', toggle: '32, 3, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 33, name: 'Steampunk', price: 1000000, limited: false, lockLabel: null, img: '/wearables/33_lo.png?v=9', imgOrig: 'wearables/33_lo.png?v=9', toggle: '33, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 34, name: 'Goggles', price: 800000, limited: false, lockLabel: null, img: '/wearables/34_lo.png?v=9', imgOrig: 'wearables/34_lo.png?v=9', toggle: '34, 0, 0, 4, true', divClass: 'wear-rare wearable-div' },
  { id: 9, name: 'Green Eyes', price: 400000, limited: false, lockLabel: null, img: '/wearables/9_lo.png?v=9', imgOrig: 'img/store/wears/green_eyes.png', toggle: '9, 0, 0, 3, true', divClass: 'wearable-div' },
  { id: 10, name: 'Minion Eyes', price: 500000, limited: false, lockLabel: null, img: '/wearables/10_lo.png?v=9', imgOrig: 'img/store/wears/minion_eyes.png', toggle: '10, 0, 0, 3, true', divClass: 'wearable-div' },
  { id: 11, name: 'Mustache & Glasses', price: 700000, limited: false, lockLabel: null, img: '/wearables/11_lo.png?v=9', imgOrig: 'img/store/wears/mustache_and_glasses.png', toggle: '11, 0, 0, 4, true', divClass: 'wearable-div' },
  { id: 12, name: 'Cartoon Arms & Legs', price: 750000, limited: false, lockLabel: null, img: '/wearables/12_lo.png?v=9', imgOrig: 'wearables/12_lo.png?v=9', toggle: '12, 0, 0, 0, true', divClass: 'wearable-div' },
  { id: 13, name: 'Evil Horns', price: 750000, limited: false, lockLabel: null, img: '/wearables/13_lo.png?v=9', imgOrig: 'wearables/13_lo.png?v=9', toggle: '13, 1, 0, 0, true', divClass: 'wearable-div' },
  { id: 15, name: 'Red Hair', price: 800000, limited: false, lockLabel: null, img: '/wearables/15_lo.png?v=9', imgOrig: 'wearables/15_lo.png?v=9', toggle: '15, 0, 0, 2, true', divClass: 'wear-rare wearable-div' },
  { id: 37, name: 'Angel Halo', price: 750000, limited: false, lockLabel: null, img: '/wearables/37_lo.png?v=9', imgOrig: 'wearables/37_lo.png?v=9', toggle: '37, 1, 0, 0, true', divClass: 'wearable-div' },
  { id: 38, name: 'Angel Wings', price: 750000, limited: false, lockLabel: null, img: '/wearables/38_lo.png?v=9', imgOrig: 'wearables/38_lo.png?v=9', toggle: '38, 0, 0, 0, true', divClass: 'wearable-div' },
  { id: 41, name: 'Antlers', price: 990000, limited: false, lockLabel: null, img: '/wearables/41_lo.png?v=9', imgOrig: 'wearables/41_lo.png?v=9', toggle: '41, 1, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 42, name: 'Ring of Fire', price: 1500000, limited: false, lockLabel: null, img: '/wearables/42_lo.png?v=9', imgOrig: 'wearables/42_lo.png?v=9', toggle: '42, 0, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 137, name: 'Ring of Electricity', price: 1500000, limited: false, lockLabel: null, img: '/wearables/137_lo.png?v=9', imgOrig: 'wearables/137_lo.png?v=9', toggle: '137, 0, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 61, name: 'Leafy hat', price: 1200000, limited: false, lockLabel: null, img: '/wearables/61_lo.png?v=9', imgOrig: 'wearables/61_lo.png?v=9', toggle: '61, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 62, name: 'Ears', price: 1200000, limited: false, lockLabel: null, img: '/wearables/62_lo.png?v=9', imgOrig: 'wearables/62_lo.png?v=9', toggle: '62, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 39, name: 'Pirate Eye Patch', price: 400000, limited: false, lockLabel: null, img: '/wearables/39_lo.png?v=9', imgOrig: 'wearables/39_lo.png?v=9', toggle: '39, 0, 0, 0, true', divClass: 'wearable-div' },
  { id: 60, name: 'Cute Eyes', price: 400000, limited: false, lockLabel: null, img: '/wearables/60_lo.png?v=9', imgOrig: 'wearables/60_lo.png?v=9', toggle: '60, 0, 0, 3, true', divClass: 'wearable-div' },
  { id: 40, name: 'Pirate Hat', price: 900000, limited: false, lockLabel: null, img: '/wearables/40_lo.png?v=9', imgOrig: 'wearables/40_lo.png?v=9', toggle: '40, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 3, name: 'Wooden Shield', price: 400000, limited: false, lockLabel: null, img: '/wearables/3_lo.png?v=9', imgOrig: 'img/store/wears/wooden_shield.png', toggle: '3, 3, 0, 0, true', divClass: 'wearable-div' },
  { id: 58, name: 'Cute Eyes', price: 400000, limited: false, lockLabel: null, img: '/wearables/58_lo.png?v=9', imgOrig: 'wearables/58_lo.png?v=9', toggle: '58, 0, 0, 3, true', divClass: 'wearable-div' },
  { id: 21, name: 'Axe', price: 600000, limited: false, lockLabel: null, img: '/wearables/21_lo.png?v=9', imgOrig: 'img/store/wears/axe.png', toggle: '21, 3, 0, 0, true', divClass: 'wearable-div' },
  { id: 22, name: 'Sword', price: 600000, limited: false, lockLabel: null, img: '/wearables/22_lo.png?v=9', imgOrig: 'img/store/wears/sword.png', toggle: '22, 4, 0, 0, true', divClass: 'wearable-div' },
  { id: 54, name: 'Sheriff Badge', price: 400000, limited: false, lockLabel: null, img: '/wearables/54_lo.png?v=9', imgOrig: 'wearables/54_lo.png?v=9', toggle: '54, 0, 0, 0, true', divClass: 'wearable-div' },
  { id: 53, name: 'Barbed Wire', price: 800000, limited: false, lockLabel: null, img: '/wearables/53_lo.png?v=9', imgOrig: 'wearables/53_lo.png?v=9', toggle: '53, 0, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 70, name: 'Circle Saw', price: 800000, limited: false, lockLabel: null, img: '/wearables/70_lo.png?v=9', imgOrig: 'wearables/70_lo.png?v=9', toggle: '70, 0, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 16, name: 'Spikes', price: 1500000, limited: false, lockLabel: null, img: '/wearables/16_lo.png?v=9', imgOrig: 'wearables/16_lo.png?v=9', toggle: '16, 0, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 17, name: 'Spine Ball', price: 1900000, limited: false, lockLabel: null, img: '/wearables/17_lo.png?v=9', imgOrig: 'wearables/17_lo.png?v=9', toggle: '17, 0, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 18, name: 'Thug Life Glasses', price: 1000000, limited: false, lockLabel: null, img: '/wearables/18_lo.png?v=9', imgOrig: 'img/store/wears/thuglife_glasses.png', toggle: '18, 0, 0, 4, true', divClass: 'wear-rare wearable-div' },
  { id: 19, name: 'Thug Life Smoke', price: 1000000, limited: false, lockLabel: null, img: '/wearables/19_lo.png?v=9', imgOrig: 'img/store/wears/thuglife_smoke.png', toggle: '19, 0, 0, 0, true', divClass: 'wear-rare wearable-div' },
  { id: 20, name: 'Thug Life Cap', price: 1200000, limited: false, lockLabel: null, img: '/wearables/20_lo.png?v=9', imgOrig: 'img/store/wears/thuglife_black_hat.png', toggle: '20, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 26, name: 'Officer hat', price: 2200000, limited: false, lockLabel: null, img: '/wearables/26_lo.png?v=9', imgOrig: 'wearables/26_lo.png?v=9', toggle: '26, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 24, name: 'Viking Helmet', price: 800000, limited: false, lockLabel: null, img: '/wearables/24_lo.png?v=9', imgOrig: 'img/store/wears/viking_helmet.png', toggle: '24, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 23, name: 'Witch Hat', price: 900000, limited: false, lockLabel: null, img: '/wearables/23_lo.png?v=9', imgOrig: 'img/store/wears/witch_hat.png', toggle: '23, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 25, name: 'Feather Hat', price: 900000, limited: false, lockLabel: null, img: '/wearables/25_lo.png?v=9', imgOrig: 'img/store/wears/lady_hat.png', toggle: '25, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 28, name: 'Blue Fedora', price: 1900000, limited: false, lockLabel: null, img: '/wearables/28_lo.png?v=9', imgOrig: 'wearables/28_lo.png?v=9', toggle: '28, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 29, name: 'Red cap', price: 1400000, limited: false, lockLabel: null, img: '/wearables/29_lo.png?v=9', imgOrig: 'wearables/29_lo.png?v=9', toggle: '29, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 6, name: 'Blue Partyhat', price: 2147000, limited: false, lockLabel: null, img: '/wearables/6_lo.png?v=9', imgOrig: 'img/store/wears/blue_partyhat.png', toggle: '6, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 7, name: 'Green Partyhat', price: 2147000, limited: false, lockLabel: null, img: '/wearables/7_lo.png?v=9', imgOrig: 'wearables/7_lo.png?v=9', toggle: '7, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 8, name: 'Yellow Partyhat', price: null, limited: true, lockLabel: '(Gold Members)', img: '/wearables/8_lo.png?v=9', imgOrig: 'img/store/wears/yellow_partyhat.png', toggle: '1, 0, 1, true', divClass: 'wear-common wearable-div' },
  { id: 27, name: 'Yellow Glasses', price: 1200000, limited: false, lockLabel: null, img: '/wearables/27_lo.png?v=9', imgOrig: 'wearables/27_lo.png?v=9', toggle: '27, 0, 0, 4, true', divClass: 'wear-rare wearable-div' },
  { id: 35, name: 'Jester Hat', price: null, limited: true, lockLabel: '(Level 150)', img: '/wearables/35_lo.png?v=9', imgOrig: 'wearables/35_lo.png?v=9', toggle: '1, 0, 1, true', divClass: 'wear-common wearable-div' },
  { id: 36, name: 'Graduation Hat', price: null, limited: true, lockLabel: '(Level 200)', img: '/wearables/36_lo.png?v=9', imgOrig: 'wearables/36_lo.png?v=9', toggle: '1, 0, 1, true', divClass: 'wear-common wearable-div' },
  { id: 2, name: 'Wizard Hat', price: 2900000, limited: false, lockLabel: null, img: '/wearables/2_lo.png?v=9', imgOrig: 'img/store/wears/wizard_hat2.png', toggle: '2, 1, 0, 1, true', divClass: 'wear-rare wearable-div' },
  { id: 1, name: 'Santa Hat', price: 4000000, limited: false, lockLabel: null, img: '/wearables/1_lo.png?v=9', imgOrig: 'img/store/wears/santa_hat.png', toggle: '1, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 67, name: 'Elf hat', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/67_lo.png?v=9', imgOrig: 'wearables/67_lo.png?v=9', toggle: '67, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
  { id: 113, name: 'Designer Cap', price: null, limited: true, lockLabel: '(Limited Edition)', img: '/wearables/113_lo.png?v=9', imgOrig: 'wearables/113_lo.png?v=9', toggle: '113, 1, 0, 1, true', divClass: 'wear-legend wearable-div' },
];

// Legacy simple price map for backward compat (used elsewhere)
export const WEARABLE_PRICES = WEARABLES.reduce((acc, w) => { if (w.price) acc[w.id] = w.price; return acc; }, {});
