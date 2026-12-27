// qa-gift-card-product.mjs: create, inspect or delete the test gift card product "QA Gift card" (2 values) on the dev store (PRD-33, F20).
// Run from tools/: node qa/qa-gift-card-product.mjs plan|create|delete
// Uses the saved "shopify store auth" session. Only touches the product handle qa-gift-card. Never order it.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const STORE = 'dev-somehow.myshopify.com';
const HANDLE = 'qa-gift-card';
const WORK = join(dirname(fileURLToPath(import.meta.url)), '.state', 'qa-gift-card-product');

const QUERY = {
  find: `query QaGiftFind { products(first: 5, query: "handle:${HANDLE}") { nodes { id handle status isGiftCard tags onlineStoreUrl variants(first: 5) { nodes { id title price availableForSale } } } } publications(first: 10) { nodes { id catalog { title } } } }`,
  create: 'mutation QaGiftCreate($input: ProductSetInput!) { productSet(input: $input, synchronous: true) { product { id handle isGiftCard } userErrors { field message } } }',
  publish: 'mutation QaGiftPublish($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { field message } } }',
  remove: 'mutation QaGiftDelete($input: ProductDeleteInput!) { productDelete(input: $input) { deletedProductId userErrors { field message } } }',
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
  if (!json?.data || json.error) throw new Error(`${label}: ${json?.error?.message || (result.stderr || out).slice(0, 700)}`);
  const errors = Object.values(json.data).flatMap((value) => value?.userErrors || []);
  if (errors.length) throw new Error(`${label}: ${JSON.stringify(errors)}`);
  return json.data;
}

const mode = process.argv[2];
if (!['plan', 'create', 'delete'].includes(mode)) {
  console.error('Usage: node qa/qa-gift-card-product.mjs plan|create|delete');
  process.exit(2);
}
const found = run('find');
const existing = found.products.nodes.find((node) => node.handle === HANDLE);
if (mode === 'plan') {
  console.log(existing ? JSON.stringify(existing, null, 1) : 'ABSENT');
} else if (mode === 'create') {
  if (existing) {
    console.log('EXISTS', existing.id);
  } else {
    const online = found.publications.nodes.find((node) => /online store/i.test(node.catalog?.title || ''));
    if (!online) throw new Error('Online Store publication not found');
    const values = ['$10', '$25'];
    const { product } = run('create', {
      input: {
        title: 'QA Gift card',
        handle: HANDLE,
        giftCard: true,
        status: 'ACTIVE',
        tags: ['qa-test'],
        productOptions: [{ name: 'Denominations', values: values.map((name) => ({ name })) }],
        variants: values.map((name) => ({ optionValues: [{ optionName: 'Denominations', name }], price: name.slice(1) })),
      },
    }).productSet;
    run('publish', { id: product.id, input: [{ publicationId: online.id }] });
    console.log('CREATED', product.id, product.handle, 'gift card:', product.isGiftCard);
  }
} else if (existing) {
  if (!existing.tags.includes('qa-test')) throw new Error('Product lacks the qa-test tag; delete stopped');
  run('remove', { input: { id: existing.id } });
  console.log('DELETED', existing.id);
} else {
  console.log('ABSENT');
}
