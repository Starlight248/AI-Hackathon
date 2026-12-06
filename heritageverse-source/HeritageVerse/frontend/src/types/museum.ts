export type Mode = 'guided' | 'free';
export type Gallery = {
  id: string;
  name: string;
  malay: string;
  floor: number;
  color: string;
  theme: string;
  intro: string;
  source: string;
};
export type Exhibit = {
  id: string;
  gallery: string;
  name: string;
  malay: string;
  period: string;
  material: string;
  prop: string;
  color: string;
  description: string;
  source: string;
  theme?: string;
  model?: string;
};
export type Citation = { title: string; url: string };
export type GuideReply = { answer: string; sources: Citation[]; topicId: string | null; mode: 'knowledge-base' | 'llm' };
