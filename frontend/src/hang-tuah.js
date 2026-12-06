const exhibition = { title: 'Bernama exhibition report', url: 'https://bernama.com/bm/news.php?id=2304866' };
const catalogue = { title: 'National Library Board exhibition catalogue', url: 'https://exhibitions.nlb.gov.sg/files/tmw/nlb-tmw-exh-guide_eng_e-version.pdf#page=15' };

export const hangTuahSections = [
  {
    id: 'hang-tuah', title: 'The 2024 Hang Tuah Exhibition', aliases: ['Hang Tuah', 'Pameran Hang Tuah', '汉都亚'],
    text: 'The 2024 Pameran Hang Tuah in Melaka presented about 20 artefacts and 20 manuscripts. It explored Hang Tuah’s origins, character and voyages alongside the diplomacy and maritime trade of the Melaka Sultanate.',
    sources: [exhibition],
  },
  {
    id: 'hang-tuah-manuscript', title: 'Hikayat Hang Tuah Manuscripts', aliases: ['Hikayat Hang Tuah', 'Hang Tuah manuscript', '1758', '汉都亚传奇'],
    text: 'Singapore’s National Library Board catalogue describes the 1758 copy from Leiden University Libraries as the oldest surviving manuscript. Its colophon names the copyist, Mir Abdul Latif, praises Hang Tuah’s courage, wit and loyalty, and recommends the story to readers who feel low. The National Library of Malaysia holds two other copies, inscribed on UNESCO’s Memory of the World Register in 2001.',
    sources: [catalogue, { title: 'UNESCO Memory of the World', url: 'https://www.unesco.org/en/memory-world/hikayat-hang-tuah' }],
  },
  {
    id: 'hang-tuah-keris', title: 'Keris Sundang and Keris Hukum', aliases: ['keris sundang', 'keris hukum', 'bintan'],
    text: 'A family from Bintan, Indonesia, passed down a Keris Sundang and a pair of Keris Hukum before handing them over in Melaka. The family tradition links the blades to Hang Tuah, and Bernama reported the attribution as a belief.',
    sources: [{ title: 'Bernama illustrated report', url: 'https://www.bernama.com/bm/news.php?id=2321603' }],
  },
  {
    id: 'hang-tuah-pattani', title: 'Keris Melaka from Pattani', aliases: ['keris melaka', 'pattani'],
    text: 'A Keris Melaka and three other weapons came from southern Thailand for the exhibition. Their collector described them as possible fifteenth-century gifts from the Melaka Sultanate to Pattani. The exhibition used that account to explore ties between the two Malay kingdoms.',
    sources: [{ title: 'Melaka Hari Ini exhibit report', url: 'https://www.melakahariini.my/keris-melaka-dari-pattani-antara-tarikan-di-pameran-hang-tuah/' }],
  },
  {
    id: 'hang-tuah-ryukyu', title: 'Rekidai Hōan Diplomatic Records', aliases: ['rekidai hoan', 'ryukyu', '1480', '历代宝案'],
    text: 'Ryukyu’s diplomatic records document fifteenth-century contact with Melaka. Researchers have linked an admiral mentioned in a 1480 letter to Hang Tuah based on its date and the likely officeholder. The letter leaves the admiral unnamed.',
    sources: [exhibition, { title: 'Koleksi Tamadun Pahang research record', url: 'https://tamadunpahang.ump.edu.my/detailsg.php?det=22' }],
  },
  {
    id: 'hang-tuah-voyages', title: 'Mendam Berahi and Peca de Malacca', aliases: ['mendam berahi', 'peca de malacca', 'cannon', 'hang tuah voyages'],
    text: 'A reconstruction of part of the Mendam Berahi illustrated voyages attributed to Hang Tuah, including journeys to Pattani, Japan and Istanbul. A replica of the Peca de Malacca cannon presented the Sultanate’s military history. Organisers said the original was found at Lisbon’s Military Museum.',
    sources: [exhibition],
  },
  {
    id: 'hang-tuah-centre', title: 'Hang Tuah Centre in Duyong', aliases: ['hang tuah centre', 'hang tuah center', 'duyong', 'hang mahmud', 'dang merdu'],
    text: 'At its 2024 reopening, the Hang Tuah Centre in Duyong introduced two areas named for Hang Tuah’s parents, Hang Mahmud and Dang Merdu. Projections, holograms and interactive displays tell stories of his adventures and Melaka’s trade.',
    sources: [{ title: 'Melaka Hari Ini interview', url: 'https://www.melakahariini.my/hang-tuah-centre-muzium-pertama-guna-teknologi-ai/' }],
  },
];
