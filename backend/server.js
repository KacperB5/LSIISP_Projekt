const path = require('path');
const fs = require('fs');
const express = require('express');
const api = require('./trasy');
const { BladApi } = require('./narzedzia');

const PORT = Number(process.env.PORT) || 3000;
const FRONTEND = path.join(__dirname, '..', 'client', 'dist');
const jestFrontend = fs.existsSync(path.join(FRONTEND, 'index.html'));

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 'loopback');

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
  });
  next();
});

app.use(express.json({ limit: '100kb' }));

app.use('/api', api);

app.use('/api', (req, res) => {
  res.status(404).json({ bledy: ['Nie ma takiego adresu API.'] });
});

if (jestFrontend) {
  app.use(express.static(FRONTEND));
  app.get('/{*sciezka}', (req, res) => {
    res.sendFile(path.join(FRONTEND, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('Serwer działa. Strona nie jest zbudowana, uruchom: npm run build');
  });
}

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof BladApi) return res.status(err.status).json({ bledy: err.bledy });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ bledy: ['Nieprawidłowy format danych (JSON).'] });
  if (err.code === 'ERR_SQLITE_ERROR' && /UNIQUE constraint/i.test(err.message)) {
    return res.status(409).json({ bledy: ['Takie dane już istnieją.'] });
  }
  if (err.code === 'ERR_SQLITE_ERROR' && /constraint/i.test(err.message)) {
    return res.status(400).json({ bledy: ['Dane nie spełniają wymagań bazy.'] });
  }
  console.error(err);
  res.status(500).json({ bledy: ['Wewnętrzny błąd serwera.'] });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Serwer działa na http://localhost:${PORT}`);
  });
}

module.exports = app;
