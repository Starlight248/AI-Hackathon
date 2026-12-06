import { readFileSync } from 'node:fs';
import { createMuseumGuide } from './src/guide-knowledge.js';
import { askGuide as askSourceGuide } from '../heritageverse-source/HeritageVerse/backend/agent.js';

const knowledge = JSON.parse(readFileSync(new URL('../muzium_knowledge%20base', import.meta.url), 'utf8'));

export const answerMuseumGuide = createMuseumGuide(knowledge, askSourceGuide);
