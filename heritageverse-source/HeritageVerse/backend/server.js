import express from 'express';
import { fileURLToPath } from 'node:url';
import { askGuide } from './agent.js';

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '12kb' }));
app.post('/api/guide', async (req, res) => {
  const input = req.body;
  if (typeof input?.question !== 'string' || !input.question.trim() || input.question.trim().length > 500) {
    return res.status(400).json({ error: 'Provide a question between 1 and 500 characters.' });
  }
  const { exhibitId, gallery, previousTopic } = input;
  res.json(await askGuide({
    question: input.question.trim(),
    exhibitId: typeof exhibitId === 'string' ? exhibitId : null,
    gallery: typeof gallery === 'string' ? gallery : null,
    previousTopic: typeof previousTopic === 'string' ? previousTopic : null,
  }));
});
app.use(express.static(fileURLToPath(new URL('../frontend/dist/', import.meta.url))));
app.get('/', (_req, res) => res.sendFile(fileURLToPath(new URL('../frontend/dist/index.html', import.meta.url))));
app.use((error, _req, res, _next) => {
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ error: 'The request body could not be read.' });
  }
  res.status(500).json({ error: 'The museum guide is temporarily unavailable.' });
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => console.log('HeritageVerse listening on port ' + port));
}
