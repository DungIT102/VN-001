// PRD-28: one test value on ONE product (user's permission 2026-12-26). Run from the repo root.
//   node complementary-metafield.mjs read | set <handle,handle,handle> | delete
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const STORE = 'dev-somehow.myshopify.com';
const HANDLE = 'qa-stock-states'; // the only product the permission covers: not a parameter on purpose
const NAMESPACE = 'shopify--discovery--product_recommendation';
const KEY = 'complementary_products';
const work = mkdtempSync(join(tmpdir(), 'prd28-'));

function run(label, query, variables) {
  const queryFile = join(work, `${label}.graphql`);
  const varsFile = join(work, `${label}.json`);
  writeFileSync(queryFile, query);
  writeFileSync(varsFile, JSON.stringify(variables));
  const args = ['store', 'execute', '--store', STORE, '--query-file', `"${queryFile}"`, '--variable-file', `"${varsFile}"`, '--json', '--no-input'];
  if (query.startsWith('mutation')) args.push('--allow-mutations');
  const res = spawnSync('shopify', args, { shell: true, encoding: 'utf8' });
  const out = (res.stdout || '').trim();
  let json = null;
  try { json = JSON.parse(out.slice(out.indexOf('{'))); } catch { /* reported below */ }
  if (!json || json.error || !json.data) throw new Error(`${label}: ${JSON.stringify(json?.error) ?? (res.stderr || out).slice(0, 800)}`);
  return json.data;
}

const product = (handle) => run(`get-${handle}`, `query P($id: ProductIdentifierInput!) { productByIdentifier(identifier: $id) { id handle status metafield(namespace: "${NAMESPACE}", key: "${KEY}") { type value } styleWith: metafield(namespace: "custom", key: "style_with") { value } } }`, { id: { handle } }).productByIdentifier;

const [mode, handles = ''] = process.argv.slice(2);
const target = product(HANDLE);
if (!target) throw new Error(`${HANDLE} not found`);

if (mode === 'set') {
  const list = handles.split(',').filter(Boolean);
  if (list.length !== 3) throw new Error('set needs exactly 3 handles');
  if (target.metafield) throw new Error('already has a value, refusing to overwrite: ' + target.metafield.value);
  const ids = list.map((handle) => {
    const found = product(handle);
    if (!found || found.status !== 'ACTIVE') throw new Error(`${handle}: missing or not active`);
    return found.id;
  });
  const { metafieldsSet } = run('set', 'mutation S($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { metafields { key } userErrors { field message code } } }', { m: [{ ownerId: target.id, namespace: NAMESPACE, key: KEY, type: 'list.product_reference', value: JSON.stringify(ids) }] });
  if (metafieldsSet.userErrors.length) throw new Error(JSON.stringify(metafieldsSet.userErrors));
} else if (mode === 'delete') {
  const { metafieldsDelete } = run('delete', 'mutation D($m: [MetafieldIdentifierInput!]!) { metafieldsDelete(metafields: $m) { deletedMetafields { key } userErrors { field message } } }', { m: [{ ownerId: target.id, namespace: NAMESPACE, key: KEY }] });
  if (metafieldsDelete.userErrors.length) throw new Error(JSON.stringify(metafieldsDelete.userErrors));
} else if (mode !== 'read') throw new Error('read | set a,b,c | delete');

console.log(mode, JSON.stringify(product(HANDLE), null, 2));
