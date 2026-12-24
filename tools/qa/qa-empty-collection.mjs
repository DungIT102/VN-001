// qa-empty-collection.mjs: create or delete the empty test collection "qa-empty" on the dev store (PRD-24, empty first tab).
// Run from tools/: node qa/qa-empty-collection.mjs create|delete
// Uses the saved "shopify store auth" session (write_products, write_publications). Only touches the handle qa-empty.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const STORE = 'dev-somehow.myshopify.com';
const HANDLE = 'qa-empty';
const WORK = join(dirname(fileURLToPath(import.meta.url)), '.state', 'qa-empty');

const QUERY = {
  find: `query QaEmptyFind { collections(first: 5, query: "handle:${HANDLE}") { nodes { id handle productsCount { count } } } publications(first: 10) { nodes { id catalog { title } } } }`,
  create: 'mutation QaEmptyCreate($input: CollectionInput!) { collectionCreate(input: $input) { collection { id handle } userErrors { field message } } }',
  publish: 'mutation QaEmptyPublish($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { field message } } }',
  remove: 'mutation QaEmptyDelete($input: CollectionDeleteInput!) { collectionDelete(input: $input) { deletedCollectionId userErrors { field message } } }',
};

function run(label, variables) {
  mkdirSync(WORK, { recursive: true });
  const queryFile = join(WORK, `${label}.graphql`);
  writeFileSync(queryFile, QUERY[label]);
  const args = ['store', 'execute', '--store', STORE, '--query-file', `"${queryFile}"`, '--json', '--no-input'];
  if (variables) {
    const variableFile = join(WORK, `${label}.vars.json`);
    writeFileSync(variableFile, JSON.stringify(variables));
    args.push('--variable-file', `"${variableFile}"`);
  }
  if (QUERY[label].startsWith('mutation')) args.push('--allow-mutations');
  const result = spawnSync('shopify', args, { shell: true, encoding: 'utf8' });
  const out = (result.stdout || '').trim();
  let json = null;
  try { json = JSON.parse(out.slice(out.indexOf('{'))); } catch { /* reported just below */ }
  if (!json?.data || json.error) throw new Error(`${label}: ${json?.error?.message || (result.stderr || out).slice(0, 500)}`);
  const errors = Object.values(json.data).flatMap((value) => value?.userErrors || []);
  if (errors.length) throw new Error(`${label}: ${JSON.stringify(errors)}`);
  return json.data;
}

const mode = process.argv[2];
if (mode !== 'create' && mode !== 'delete') {
  console.error('Usage: node qa/qa-empty-collection.mjs create|delete');
  process.exit(2);
}
const found = run('find');
const existing = found.collections.nodes.find((node) => node.handle === HANDLE);
if (mode === 'create') {
  if (existing) {
    console.log('EXISTS', existing.id, 'products', existing.productsCount.count);
  } else {
    const online = found.publications.nodes.find((node) => /online store/i.test(node.catalog?.title || ''));
    if (!online) throw new Error('Online Store publication not found');
    const { collection } = run('create', { input: { title: 'QA empty', handle: HANDLE } }).collectionCreate;
    run('publish', { id: collection.id, input: [{ publicationId: online.id }] });
    console.log('CREATED', collection.id, collection.handle);
  }
} else if (existing) {
  run('remove', { input: { id: existing.id } });
  console.log('DELETED', existing.id);
} else {
  console.log('NOT FOUND, nothing to delete');
}
