const museumLocations = [
  ['muzium-negara', 'Muzium Negara', 'Kuala Lumpur', 3.1377, 101.6875],
  ['royal-museum', 'Muzium Diraja', 'Kuala Lumpur', 3.1300, 101.6982],
  ['wetland-studios', 'Wetland Studios Putrajaya', 'Putrajaya', 2.9621, 101.6960],
  ['kota-kayang', 'Muzium Kota Kayang', 'Perlis', 6.4152, 100.1522],
  ['kota-kuala-kedah', 'Muzium Kota Kuala Kedah', 'Kedah', 6.1069, 100.2879],
  ['galeria-perdana', 'Galeria Perdana', 'Kedah', 6.3962, 99.8328],
  ['penang', 'Muzium Negeri Pulau Pinang', 'Pulau Pinang', 5.4203, 100.3374],
  ['perak', 'Muzium Perak', 'Perak', 4.8580, 100.7460],
  ['sultan-alam-shah', 'Muzium Sultan Alam Shah', 'Selangor', 3.0752, 101.5220],
  ['lukut', 'Muzium Lukut', 'Negeri Sembilan', 2.5756, 101.8277],
  ['architecture', 'Muzium Seni Bina Malaysia', 'Melaka', 2.1922, 102.2497],
  ['kota-johor-lama', 'Muzium Kota Johor Lama', 'Johor', 1.5812, 104.0182],
  ['sungai-lembing', 'Muzium Sungai Lembing', 'Pahang', 3.9180, 103.0340],
  ['kelantan', 'Muzium Negeri Kelantan', 'Kelantan', 6.1256, 102.2400],
  ['terengganu', 'Muzium Negeri Terengganu', 'Terengganu', 5.3208, 103.0973],
  ['sarawak', 'Borneo Cultures Museum', 'Sarawak', 1.5558, 110.3421],
  ['sarawak-cultural-village', 'Sarawak Cultural Village', 'Sarawak', 1.7492, 110.3161],
  ['sabah', 'Muzium Sabah', 'Sabah', 5.9604, 116.0739],
  ['labuan', 'Muzium Labuan', 'Labuan', 5.2795, 115.2460],
] as const;

export const museumSites = museumLocations.map(([id, name, region, latitude, longitude]) => ({ id, name, region, latitude, longitude }));
