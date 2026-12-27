// Example listings shown until the agency publishes its first real one. The pictures are 3D renders.
const L = (id, type, mode, price, gov, area, rooms, baths, surface, floor, features, photos, description, more) => ({ id, type, mode, price, gov, area, rooms, baths, surface, floor, features, photos: photos.map((p) => `/img/biens/${p}.webp`), description, title: '', video: '', status: 'available', available_from: null, featured: false, sample: true, ...more });
export const SAMPLES = [
  L(1, 'villa', 'sale', 890000, 'tunis', 'La Marsa', 4, 3, 320, null, ['parking', 'garden', 'pool', 'ac', 'heating', 'terrace'], ['villa', 'salon', 'chambre', 'cuisine', 'villadusk'], 'Villa contemporaine avec piscine, jardin et grande terrasse. Séjour lumineux, cuisine équipée, trois salles de bain.', { featured: true }),
  L(2, 'apartment', 'rent', 1200, 'benarous', 'Ezzahra', 2, 1, 95, 3, ['lift', 'terrace', 'ac', 'gas', 'secure'], ['apart', 'cuisine', 'chambre'], 'Appartement S+2 avec balcon, cuisine ouverte et ascenseur, dans une résidence gardée.', { featured: true }),
  L(3, 'business', 'sale', 145000, 'tunis', 'Bab El Khadra', null, 1, 80, 0, ['ac', 'secure'], ['shop', 'boutique'], 'Fonds de commerce sur une rue passante, vitrine de 9 mètres, agencement et stock inclus.', { featured: true }),
  L(4, 'cafe', 'sale', 210000, 'manouba', 'Den Den', null, 2, 140, 0, ['terrace', 'ac', 'gas'], ['cafe', 'cafeint'], 'Café équipé avec terrasse, comptoir et machine professionnelle. Prêt à ouvrir.', { featured: true }),
  L(5, 'floor', 'night', 180, 'tunis', 'Sidi Bou Said', 2, 1, 110, 1, ['furnished', 'sea', 'terrace', 'ac', 'entrance'], ['tunisien', 'chambre', 'villadusk'], 'Étage de villa meublé, salon tunisien et zellige, entrée indépendante. Deux nuits minimum.', { featured: true }),
  L(6, 'studio', 'rent', 650, 'manouba', 'Manouba', null, 1, 42, 2, ['furnished', 'ac', 'gas'], ['studio', 'cuisine'], 'Studio meublé et lumineux, coin bureau, proche du campus.', { status: 'reserved' }),
  L(7, 'office', 'rent', 1800, 'tunis', 'Lac 2', null, 2, 130, 4, ['lift', 'parking', 'ac', 'secure'], ['bureau', 'apart'], 'Plateau de bureaux ouvert, câblé, deux places de parking.'),
  L(8, 'shop', 'rent', 950, 'benarous', 'Ben Arous', null, 1, 60, 0, ['ac'], ['boutique', 'shop'], 'Local commercial avec vitrine, rideau métallique et réserve.'),
  L(9, 'villa', 'rent', 2600, 'benarous', 'Boumhel', 3, 2, 240, null, ['garden', 'parking', 'heating', 'terrace'], ['villadusk', 'tunisien', 'chambre'], 'Villa S+3 avec jardin planté et salon tunisien.', { status: 'closed' }),
];
