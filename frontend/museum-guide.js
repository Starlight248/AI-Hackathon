import { readFileSync } from 'node:fs';
import { galleryExhibits } from './src/gallery-exhibits.js';
import { hangTuahSections } from './src/hang-tuah.js';
import { askGuide as askSourceGuide } from '../heritageverse-source/HeritageVerse/backend/agent.js';

const knowledge = JSON.parse(readFileSync(new URL('../muzium_knowledge%20base', import.meta.url), 'utf8'));
const exhibitRecords = {
  'al-quran': 'quran-seratus-tahun', pendinng: 'pending', 'keris-liau-lingga': 'keris-riau-lingga',
  'ribbed-jar': 'turiang-5', 'footring-bowl': 'turiang-6', 'lugged-jar': 'turiang-7',
  'wide-mouth-jar': 'turiang-8', 'ring-handles-jar': 'turiang-9',
};

const normalize = value => value.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
  .replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
const matches = (question, term) => {
  const value = normalize(term);
  if (!value) return false;
  return /\p{Script=Han}/u.test(value) ? question.includes(value) : (` ${question} `).includes(` ${value} `);
};
const records = [
  ...knowledge.records.map(record => ({
    ...record,
    aliases: [...record.aliases, ...Object.values(record.name), ...galleryExhibits
      .filter(exhibit => (exhibitRecords[exhibit.id] ?? exhibit.id) === record.id).map(exhibit => exhibit.title)],
  })),
  ...hangTuahSections.map(({ id, title, aliases, text, sources }) => ({ id, aliases, name: { en: title }, summary: { text: { en: text }, sources }, facts: [] })),
];

const termsByFact = {
  opening: ['when', 'built', 'opened', '开馆'], hours: ['hours', 'opening times', 'open today', '几点'],
  building: ['architecture', 'building', 'roof', '建筑'], hilt: ['hilt', 'handle', '剑柄'], blade: ['blade', '刀刃'],
  date: ['when', 'old', 'date', '年代'], age: ['when', 'old', 'age', '年代'],
  findspot: ['where', 'found', '发现'], discovery: ['found', 'discovered', '发现'],
  cargo: ['cargo', 'carried', '货物'], route: ['route', 'sailed', '路线'], decoration: ['decoration', 'design'],
};

export async function answerMuseumGuide({ question, exhibitId, previousTopic }) {
  const query = normalize(question);
  const language = /\p{Script=Han}/u.test(question) ? 'zh' : /\b(apa|di mana|bagaimana|ceritakan|bila)\b/i.test(question) ? 'ms' : 'en';
  const reply = (answer, sources = [], topicId = null) => ({ answer, sources, topicId });
  if (/^(hello|hi|hey|hello bird|hi bird|你好|halo)$/.test(query)) {
    return reply({ en: 'Hello! I’m your Bird Guide. Ask me about Gallery B, the Turiang shipwreck, or Hang Tuah.', zh: '你好！我是你的小鸟导览。你可以问我 B 展厅、吐良号沉船或汉都亚。', ms: 'Hai! Saya pemandu anda. Tanya saya tentang Galeri B, kapal karam Turiang atau Hang Tuah.' }[language]);
  }
  if (/\b(where|how)\b.*\b(enter|entrance|get to|find)\b.*\bgallery b\b|怎么.*b\s*展厅|b\s*展厅.*怎么/.test(query)) {
    return reply({ en: 'To reach Gallery B in this museum, take the front entrance on the left side of the lobby. The rear door brings you back to the lobby.', zh: '在大厅左侧靠前的位置进入 B 展厅。从展厅后门可以回到大厅。', ms: 'Masuk ke Galeri B melalui pintu hadapan di sebelah kiri lobi. Pintu belakang membawa anda kembali ke lobi.' }[language]);
  }
  const ranked = records.map(record => {
    const score = Math.max(0, ...record.aliases.filter(alias => matches(query, alias)).map(alias => normalize(alias).length));
    return { record, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score);
  const contextId = exhibitRecords[exhibitId] ?? exhibitId;
  const exhibition = records.find(record => record.id === contextId);
  const earlier = records.find(record => record.id === previousTopic);
  const contextual = /\b(this|that|it|more)\b|它|这个|這個|ini|itu/.test(query);
  const record = ranked[0]?.record ?? (contextual ? earlier ?? exhibition : undefined);
  if (!record) return askSourceGuide({ question, exhibitId });

  const fact = record.facts.find(item => termsByFact[item.key]?.some(term => matches(query, term)));
  const nextFact = /^(tell me more|more|继续|继续说|ceritakan lagi)/.test(query) ? record.facts[0] : undefined;
  const item = fact ?? nextFact ?? record.summary;
  const sources = item.sources ?? (item.sourceIds ?? []).map(id => knowledge.sources[id])
    .filter(Boolean).map(({ title, url }) => ({ title, url }));
  return reply(item.text[language] ?? item.text.en, sources, record.id);
}
