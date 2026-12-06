import { galleries, exhibits, demoHeritage, directorySource, museumSource } from '../../backend/knowledge/museum.mjs';
import type { Exhibit, Gallery } from './types/museum';

export const museumGalleries: Gallery[] = galleries;
export const museumExhibits: Exhibit[] = [...exhibits, ...demoHeritage];
export { directorySource, museumSource };
