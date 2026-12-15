const express = require('express');
const { idZParametru, miesiacZZapytania } = require('./narzedzia');
const { wymagaLogowania } = require('./autoryzacja');
const uslugi = require('./modele/uslugi');
const wpisy = require('./modele/wpisy');
const panel = require('./modele/panel');
const ustawienia = require('./modele/ustawienia');
const dane = require('./modele/dane');
const ceny = require('./modele/ceny');
const captcha = require('./modele/captcha');
const sesje = require('./modele/sesje');
const uzytkownicy = require('./modele/uzytkownicy');

const api = express.Router();

api.get('/captcha', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(captcha.utworz());
});

api.post('/auth/rejestracja', async (req, res) => {
  const uzytkownik = await uzytkownicy.zarejestruj(req.body);
  sesje.utworz(req, res, uzytkownik.id, false);
  res.status(201).json(uzytkownik);
});

api.post('/auth/logowanie', async (req, res) => {
  const uzytkownik = await uzytkownicy.zaloguj(req.body, req.ip);
  sesje.utworz(req, res, uzytkownik.id, req.body?.zapamietaj === true);
  res.json(uzytkownik);
});

api.post('/auth/wylogowanie', (req, res) => {
  sesje.usun(req, res);
  res.status(204).end();
});

api.get('/auth/ja', wymagaLogowania, (req, res) => {
  res.json(req.uzytkownik);
});

api.use(wymagaLogowania);

api.get('/panel', (req, res) => {
  res.json(panel.policz(req.uzytkownik.id, miesiacZZapytania(req.query.miesiac)));
});

api.get('/uslugi', (req, res) => {
  res.json(uslugi.lista(req.uzytkownik.id));
});

api.get('/uslugi/:id', (req, res) => {
  res.json(uslugi.pobierz(req.uzytkownik.id, idZParametru(req.params.id)));
});

api.post('/uslugi', (req, res) => {
  res.status(201).json(uslugi.dodaj(req.uzytkownik.id, req.body));
});

api.put('/uslugi/:id', (req, res) => {
  res.json(uslugi.edytuj(req.uzytkownik.id, idZParametru(req.params.id), req.body));
});

api.patch('/uslugi/:id/status', (req, res) => {
  res.json(uslugi.ustawStatus(req.uzytkownik.id, idZParametru(req.params.id), req.body?.status));
});

api.delete('/uslugi/:id', (req, res) => {
  uslugi.usun(req.uzytkownik.id, idZParametru(req.params.id));
  res.status(204).end();
});

api.get('/wpisy', (req, res) => {
  res.json(wpisy.zMiesiaca(req.uzytkownik.id, miesiacZZapytania(req.query.miesiac)));
});

api.post('/wpisy', (req, res) => {
  res.status(201).json(wpisy.dodaj(req.uzytkownik.id, req.body));
});

api.delete('/wpisy/:id', (req, res) => {
  wpisy.usun(req.uzytkownik.id, idZParametru(req.params.id));
  res.status(204).end();
});

api.get('/ustawienia', (req, res) => {
  res.json(ustawienia.pobierz(req.uzytkownik.id));
});

api.put('/ustawienia', (req, res) => {
  res.json(ustawienia.zapisz(req.uzytkownik.id, req.body));
});

api.post('/ustawienia/reset', (req, res) => {
  res.json(ustawienia.resetuj(req.uzytkownik.id));
});

api.post('/dane/reset', (req, res) => {
  res.json(dane.resetuj(req.uzytkownik.id));
});

api.get('/ceny/gry', async (req, res) => {
  res.json(await ceny.szukaj(req.query.tytul));
});

api.get('/ceny/abonamenty', async (req, res) => {
  res.json(await ceny.cennikAbonamentow(req.query.szukaj));
});

module.exports = api;
