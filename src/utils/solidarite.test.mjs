import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ts = require('typescript');

async function loadTypeScriptModule(fileName) {
  const source = await readFile(new URL(fileName, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
    },
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(compiled.outputText).toString('base64')}`
  );
}

const { calculerSolidariteVersee } = await loadTypeScriptModule('./solidarite.ts');
const { formatCurrency } = await loadTypeScriptModule('./format.ts');

test('membre ayant tout versé : affiche 150 000 FCFA depuis les versements validés', () => {
  const montant = calculerSolidariteVersee({
    versements: [
      { raison: 'solidarite', statut: 'accepte', montant: 100_000 },
      { raison: 'solidarite', statut: 'accepte', montant: 50_000 },
      { raison: 'epargne', statut: 'accepte', montant: 200_000 },
    ],
    fiche: { detteSolidarite: 0, solidaritePayee: true },
    parametres: { montantSolidarite: 150_000 },
  });

  assert.equal(montant, 150_000);
  assert.equal(formatCurrency(montant).replace(/\s/gu, ' '), '150 000 FCFA');
});

test('membre ayant tout versé sans historique de versement : repli sur la référence', () => {
  const montant = calculerSolidariteVersee({
    versements: [],
    fiche: { detteSolidarite: 0, solidaritePayee: true },
    parametres: { montantSolidarite: 150_000 },
  });

  assert.equal(montant, 150_000);
  assert.equal(formatCurrency(montant).replace(/\s/gu, ' '), '150 000 FCFA');
});

test('membre ayant versé une partie : compte uniquement les versements validés', () => {
  const montant = calculerSolidariteVersee({
    versements: [
      { raison: 'solidarite', statut: 'accepte', montant: 75_000 },
      { raison: 'solidarite', statut: 'en_attente', montant: 75_000 },
      { raison: 'solidarite', statut: 'refuse', montant: 25_000 },
    ],
    fiche: { detteSolidarite: 75_000, solidaritePayee: false },
    parametres: { montantSolidarite: 150_000 },
  });

  assert.equal(montant, 75_000);
  assert.equal(formatCurrency(montant).replace(/\s/gu, ' '), '75 000 FCFA');
});

test('membre ayant versé une partie sans historique : calcule référence moins dette', () => {
  const montant = calculerSolidariteVersee({
    versements: [],
    fiche: { detteSolidarite: 75_000, solidaritePayee: false },
    parametres: { montantSolidarite: 150_000 },
  });

  assert.equal(montant, 75_000);
  assert.equal(formatCurrency(montant).replace(/\s/gu, ' '), '75 000 FCFA');
});

test("membre n'ayant rien versé : affiche 0 FCFA (même avec renflouement ajouté à la dette)", () => {
  const montant = calculerSolidariteVersee({
    versements: [{ raison: 'solidarite', statut: 'en_attente', montant: 50_000 }],
    fiche: { detteSolidarite: 170_000, solidaritePayee: false },
    parametres: { montantSolidarite: 150_000 },
  });

  assert.equal(montant, 0);
  assert.equal(formatCurrency(montant), '0 FCFA');
});
