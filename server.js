const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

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

app.listen(PORT, () => {
  console.log(`Serwer działa na http://localhost:${PORT}`);
});