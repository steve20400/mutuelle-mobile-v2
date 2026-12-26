import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ts = require('typescript');

/** Compile le module TypeScript et l'importe tel quel : il ne dépend de rien d'autre. */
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

const { toApiError, defaultMessage } = await loadTypeScriptModule('./problemDetail.ts');

test('lit le code, les paramètres et le message du serveur', () => {
  const error = toApiError(
    {
      type: 'about:blank',
      status: 400,
      detail: 'Le montant dépasse 500 000 FCFA.',
      code: 'AMOUNT_TOO_HIGH',
      params: { max: 500000 },
      message: 'Le montant dépasse 500 000 FCFA.',
      path: '/api/sorties/demande-pret',
    },
    400
  );
  assert.equal(error.code, 'AMOUNT_TOO_HIGH');
  assert.equal(error.status, 400);
  assert.equal(error.message, 'Le montant dépasse 500 000 FCFA.');
  assert.equal(error.params.max, 500000);
  assert.equal(error.fieldErrors, undefined);
});

test('retient le détail champ par champ d\'un refus de validation', () => {
  const error = toApiError(
    {
      status: 400,
      code: 'VALIDATION_FAILED',
      message: 'Certains champs sont incorrects.',
      errors: { montant: 'Le montant du versement doit être supérieur à 0', nom: 42 },
    },
    400
  );
  assert.equal(error.code, 'VALIDATION_FAILED');
  assert.equal(error.fieldErrors.montant, 'Le montant du versement doit être supérieur à 0');
  // Une raison qui n'est pas du texte est écartée plutôt qu'affichée telle quelle.
  assert.equal('nom' in error.fieldErrors, false);
});

test('se rabat sur « detail » quand « message » manque', () => {
  const error = toApiError({ status: 409, code: 'INVALID_STATUS', detail: 'Déjà traité.' }, 409);
  assert.equal(error.message, 'Déjà traité.');
});

test('fabrique un code à partir du statut quand le serveur n\'en donne pas', () => {
  const error = toApiError({ message: 'Erreur maison' }, 500);
  assert.equal(error.code, 'HTTP_500');
  assert.equal(error.message, 'Erreur maison');
});

test("n'affiche jamais le corps d'un intermédiaire", () => {
  // Page d'erreur de l'hébergeur : du HTML, et non notre objet d'erreur.
  const error = toApiError('<html><body>502 Bad Gateway</body></html>', 502);
  assert.equal(error.code, 'HTTP_502');
  assert.equal(error.message, defaultMessage(502));
  assert.equal(error.message.includes('html'), false);
});

test('reste utilisable sur une réponse vide', () => {
  const error = toApiError(null, 403);
  assert.equal(error.code, 'HTTP_403');
  assert.equal(error.message, defaultMessage(403));
  assert.deepEqual(error.params, {});
});
