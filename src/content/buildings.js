// The twenty building types of the town, in metres. Each is a mix of shared
// parts: a wall, a ground floor, balconies and a roof. All but the towers are
// twelve metres deep, so any of them can stand wall to wall in a row.
const kind = (w, floors, wall, base, roof, balcony = 0, d = 12) => ({
  w,
  d,
  floors,
  wall,
  base,
  roof,
  balcony,
});
export const kinds = {
  chai: kind(9, 2, 'home', 'shop', 'gable'),
  rowhouse: kind(9, 3, 'brick', 'home', 'gable'),
  narrow: kind(9, 5, 'home', 'shop', 'tank', 1),
  corner: kind(12, 4, 'arch', 'shop', 'cupola'),
  walkup: kind(12, 4, 'home', 'shop', 'garden', 1),
  flats: kind(12, 6, 'home', 'shop', 'solar', 2),
  loft: kind(12, 5, 'brick', 'arcade', 'tank'),
  terrace: kind(12, 5, 'home', 'home', 'steps'),
  arcade: kind(15, 3, 'arch', 'arcade', 'garden'),
  mansion: kind(15, 4, 'arch', 'home', 'mansard'),
  court: kind(15, 7, 'home', 'shop', 'tank', 2),
  office: kind(15, 8, 'band', 'arcade', 'solar'),
  block: kind(18, 8, 'home', 'shop', 'garden', 2),
  bazaar: kind(18, 2, 'arch', 'arcade', 'vault'),
  hostel: kind(18, 6, 'band', 'shop', 'deck'),
  civic: kind(18, 3, 'arch', 'hall', 'dome'),
  tower: kind(22, 18, 'glass', 'hall', 'mast', 0, 20),
  spire: kind(18, 13, 'glass', 'hall', 'mast', 0, 18),
  slab: kind(20, 11, 'glass', 'hall', 'garden', 0, 18),
  crown: kind(20, 15, 'glass', 'hall', 'deck', 0, 20),
};
