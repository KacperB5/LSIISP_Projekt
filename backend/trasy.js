const express = require('express');
const { idZParametru, miesiacZZapytania } = require('./narzedzia');
const uslugi = require('./modele/uslugi');
const wpisy = require('./modele/wpisy');
const panel = require('./modele/panel');
const ustawienia = require('./modele/ustawienia');
const dane = require('./modele/dane');
const ceny = require('./modele/ceny');

const api = express.Router();

api.get('/panel', (req, res) => {
  res.json(panel.policz(miesiacZZapytania(req.query.miesiac)));
});

api.get('/uslugi', (req, res) => {
  res.json(uslugi.lista());
});

api.get('/uslugi/:id', (req, res) => {
  res.json(uslugi.pobierz(idZParametru(req.params.id)));
});

api.post('/uslugi', (req, res) => {
  res.status(201).json(uslugi.dodaj(req.body));
});

api.put('/uslugi/:id', (req, res) => {
  res.json(uslugi.edytuj(idZParametru(req.params.id), req.body));
});

api.patch('/uslugi/:id/status', (req, res) => {
  res.json(uslugi.ustawStatus(idZParametru(req.params.id), req.body?.status));
});

api.delete('/uslugi/:id', (req, res) => {
  uslugi.usun(idZParametru(req.params.id));
  res.status(204).end();
});

api.get('/wpisy', (req, res) => {
  res.json(wpisy.zMiesiaca(miesiacZZapytania(req.query.miesiac)));
});

api.post('/wpisy', (req, res) => {
  res.status(201).json(wpisy.dodaj(req.body));
});

api.delete('/wpisy/:id', (req, res) => {
  wpisy.usun(idZParametru(req.params.id));
  res.status(204).end();
});

api.get('/ustawienia', (req, res) => {
  res.json(ustawienia.pobierz());
});

api.put('/ustawienia', (req, res) => {
  res.json(ustawienia.zapisz(req.body));
});

api.post('/ustawienia/reset', (req, res) => {
  res.json(ustawienia.resetuj());
});

api.post('/dane/reset', (req, res) => {
  res.json(dane.resetuj());
});

api.get('/ceny/gry', async (req, res) => {
  res.json(await ceny.szukaj(req.query.tytul));
});

api.get('/ceny/abonamenty', async (req, res) => {
  res.json(await ceny.cennikAbonamentow(req.query.szukaj));
});

module.exports = api;
