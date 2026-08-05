// Skin catalog data for the replica's skin picker + shop Skins tab.
// Stub written by the integrator; Agent F4 fills in the real downloaded catalog.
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

export const SKIN_CATALOG = {
  free: [...COLOR_SKINS],
  level: [],
  buy: [],
  gold: [],
  custom: [],
};
