const path = require('path');
const fs = require('fs');
const express = require('express');
const app = express();
const PORT = 3000;

// zbudowany frontend z folderu client/dist
const FRONTEND = path.join(__dirname, 'client', 'dist');
const jestFrontend = fs.existsSync(FRONTEND);

app.use(express.json());

// pliki strony: index.html, js, css, fonty
if (jestFrontend) {
  app.use(express.static(FRONTEND));
}

app.get('/', (req, res) => {
  res.send('Serwer aplikacji do kontroli wydatków działa!');
});

const abonamenty = [
  { id: 1, nazwa: 'Xbox Game Pass', cena: 54.99 },
  { id: 2, nazwa: 'PlayStation Plus', cena: 41.00 }
];

app.get('/api/abonamenty', (req, res) => {
  res.json(abonamenty);
});

// odświeżenie np. /uslugi pokazuje stronę zamiast 404
// na końcu, żeby nie zasłaniało tras /api
if (jestFrontend) {
  app.get('/{*sciezka}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(FRONTEND, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Serwer działa na http://localhost:${PORT}`);
});