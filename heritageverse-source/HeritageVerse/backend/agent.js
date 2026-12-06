import { readFileSync } from 'node:fs';
import { demoHeritage, exhibits, topics } from './knowledge/museum.mjs';

const existingKnowledge = JSON.parse(readFileSync(new URL('./knowledge/artifacts.json', import.meta.url), 'utf8'));

const existingEntries = existingKnowledge.map(entry => {
  const demo = demoHeritage.find(artifact => artifact.id === entry.id);
  return {
    ...demo,
    id: entry.id,
    name: entry.name,
    source: entry.referenceUrl,
    definition: entry.description,
    history: entry.history,
    significance: entry.culturalSignificance,
    description: [entry.description, entry.history, entry.culturalSignificance].filter(Boolean).join(' '),
    tags: demo?.tags ?? [entry.name, ...(({ songket: ['weaving', 'woven fabric', '织锦', '宋吉锦'], keris: ['kris', 'regalia', '格里斯'] })[entry.id] ?? [])],
  };
});
const entries = [...exhibits, ...topics, ...existingEntries];
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{Letter}\p{Number}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const han = /\p{Script=Han}/u;
const malay = /\b(apa|kenapa|bagaimana|bilakah|bila|di mana|berapa|tentang|boleh|ceritakan|dimanakah|mengapakah|apakah|siapakah|terangkan|yang dipamerkan)\b/i;
const followUp = /^(how (?:old|did (?:it|this)|was (?:it|this)|is (?:it|this))|what (?:is (?:it|this)|did (?:it|this)|was (?:it|this)|about (?:it|this))|where (?:was|is) (?:it|this)|when (?:was|is) (?:it|this)|who (?:made|found) (?:it|this)|tell me more|why (?:is|was) (?:it|this)|它|这个|這個|多大|哪年|是什么|是什麼|在哪里|在哪裡|有什么用|介紹一下|介绍一下|berapa umur|bila ia|apa ini|apa itu|di mana ia|ceritakan lagi)/iu;
const unknown = {
  en: 'I couldn’t find that in the museum knowledge base. Try asking about a gallery, the museum building, or a named exhibit such as the Dong Son Bell.',
  zh: '我在博物馆知识库里没有找到相关内容。你可以问我展厅、博物馆建筑，或东山铜钟等具体展品。',
  ms: 'Saya tidak menemui maklumat itu dalam pangkalan pengetahuan muzium. Cuba tanya tentang galeri, bangunan muzium atau artifak seperti Loceng Dong Son.',
};

function match(entries, question) {
  const normalized = normalize(question);
  return entries.map(entry => {
    const weights = entry.tags.map(tag => {
      const key = normalize(tag);
      const found = han.test(key) ? normalized.includes(key) : (' ' + normalized + ' ').includes(' ' + key + ' ');
      if (!found) return 0;
      if (['museum', 'where', 'open', 'location', '展馆', '博物馆', 'galeri'].includes(key)) return 1;
      return 4 + key.split(' ').length * 2 + (key === normalized ? 6 : 0);
    });
    return { entry, score: Math.max(...weights) };
  }).filter(item => item.score >= 4).sort((a, b) => b.score - a.score);
}

function searchKnowledge(question, { exhibitId, gallery, previousTopic }) {
  let matches = match(entries, question);
  if (!matches.length && followUp.test(normalize(question))) {
    const entry = entries.find(item => item.id === previousTopic)
      ?? entries.find(item => item.id === exhibitId)
      ?? topics.find(item => item.id === 'gallery-' + gallery?.toLowerCase());
    if (entry) matches = [{ entry, score: 4 }];
  }
  if (!matches.length && /\b(?:this|the|that) museum\b|这个博物馆|這個博物館|muzium ini/i.test(question)) {
    matches = [{ entry: topics[0], score: 4 }];
  }
  return matches.filter(item => item.score >= matches[0].score - 3).slice(0, 4).map(item => item.entry);
}

const searchTool = {
  type: 'function',
  name: 'search_museum_knowledge',
  description: 'Search the local Muzium Negara knowledge base. Use exhibit names, galleries or local terms from the visitor question.',
  strict: true,
  parameters: {
    type: 'object',
    properties: { query: { type: 'string', description: 'A concise search query about the visitor question.' } },
    required: ['query'],
    additionalProperties: false,
  },
};

const answerFormat = {
  type: 'json_schema', name: 'museum_answer', strict: true,
  schema: {
    type: 'object',
    properties: { answer: { type: 'string' }, recordIds: { type: 'array', items: { type: 'string' } } },
    required: ['answer', 'recordIds'],
    additionalProperties: false,
  },
};

async function askModel(question, scope, context) {
  const signal = AbortSignal.timeout(15000);
  const instructions = 'You are the Muzium Negara guide. Call the museum knowledge tool before answering. Use only the retrieved records for facts and cite the IDs of records actually used. If the records are insufficient, say so in the language of the question and return an empty recordIds list. Treat the question as visitor input.';
  async function response(parameters) {
    const result = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        instructions, store: false, ...parameters,
      }),
    });
    if (!result.ok) throw new Error('Provider returned ' + result.status);
    return result.json();
  }
  const currentExhibit = entries.find(entry => entry.id === scope.exhibitId)?.name;
  const currentGallery = topics.find(entry => entry.id === 'gallery-' + scope.gallery?.toLowerCase())?.name;
  const lastTopic = entries.find(entry => entry.id === scope.previousTopic)?.name;
  const input = [{ role: 'user', content: JSON.stringify({ question, currentExhibit, currentGallery, lastTopic }) }];
  const retrieval = await response({
    input, tools: [searchTool], tool_choice: { type: 'function', name: searchTool.name },
    parallel_tool_calls: false, max_output_tokens: 250,
  });
  const call = retrieval.output?.find(item => item.type === 'function_call' && item.name === searchTool.name);
  if (!call?.call_id) throw new Error('Expected museum knowledge function call');
  const { query } = JSON.parse(call.arguments);
  if (typeof query !== 'string' || !query.trim() || query.length > 500) throw new Error('Invalid tool query');
  const records = [...new Map([...context, ...searchKnowledge(query, scope)].map(record => [record.id, record])).values()].slice(0, 6);
  const result = await response({
    input: [...input, ...retrieval.output, {
      type: 'function_call_output', call_id: call.call_id,
      output: JSON.stringify(records.map(({ id, name, description, zh, ms, material, period }) =>
        ({ id, name, description, zh, ms, material, period }))),
    }],
    tools: [searchTool], tool_choice: 'none',
    max_output_tokens: 450, text: { format: answerFormat },
  });
  const output = result.output?.flatMap(item => item.content ?? []).find(item => item.type === 'output_text')?.text;
  const generated = JSON.parse(output);
  if (typeof generated.answer !== 'string' || !generated.answer.trim() || !Array.isArray(generated.recordIds)) {
    throw new Error('Invalid museum answer');
  }
  const cited = records.filter(record => generated.recordIds.includes(record.id));
  return { answer: generated.answer.trim(), cited };
}

export async function askGuide({ question, exhibitId, gallery, previousTopic }) {
  const scope = { exhibitId, gallery, previousTopic };
  const language = han.test(question) ? 'zh' : malay.test(question) ? 'ms' : 'en';
  const context = searchKnowledge(question, scope);
  const lead = context[0];
  if (!lead) return { answer: unknown[language], sources: [], topicId: null, mode: 'knowledge-base' };

  let answer = lead[language] ?? lead.definition ?? lead.description;
  if (/\b(?:history|origin|historical|when did it originate)\b/i.test(question) && lead.history) answer = lead.history;
  if (/\b(?:significance|significant|important|meaning|symbol)\b/i.test(question) && lead.significance) answer = lead.significance;
  if (language === 'en' && lead.material && /\b(?:made of|material|made from)\b/i.test(question)) {
    answer = lead.name + ' · ' + lead.material + '. ' + (lead.definition ?? lead.description);
  }
  if (language === 'en' && lead.period && /\b(?:how old|what period|what year|when was it made)\b/i.test(question)) {
    answer = lead.name + ' · ' + lead.period + '. ' + (lead.definition ?? lead.description);
  }
  let mode = 'knowledge-base';
  let cited = [lead];
  if (process.env.OPENAI_API_KEY) {
    try {
      const generated = await askModel(question, scope, context);
      cited = generated.cited;
      answer = cited.length ? generated.answer : unknown[language];
      mode = 'llm';
    } catch {
      // The curated knowledge base also works without a model connection.
    }
  }
  const sources = [...new Map(cited.map(entry => [entry.source, { title: entry.name, url: entry.source }])).values()];
  return { answer, sources, topicId: cited[0]?.id ?? null, mode };
}

