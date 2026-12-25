import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/index.html', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/style.css', (_req, res) => {
  res.sendFile(path.join(__dirname, 'style.css'));
});

app.get('/game.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'game.js'));
});

app.get('/audio.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'audio.js'));
});

app.get('/skins.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'skins.js'));
});

app.get('/storage.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'storage.js'));
});

app.get('/themes.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'themes.js'));
});

app.get('/scorecard.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'scorecard.js'));
});

app.get('/pic1.png', (_req, res) => {
  res.sendFile(path.join(__dirname, 'pic1.png'));
});

app.use((_req, res) => {
  res.status(404).send('Not Found');
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
