// qa-blog.mjs: create, inspect or delete the test blog "QA Journal" (7 public articles, comments open) on the dev store.
// Run from tools/: node qa/qa-blog.mjs plan|create|delete
// Uses the saved "shopify store auth" session (content scope). Only touches the blog handle qa-journal.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const STORE = 'dev-somehow.myshopify.com';
const HANDLE = 'qa-journal';
const WORK = join(dirname(fileURLToPath(import.meta.url)), '.state', 'qa-blog');

const QUERY = {
  find: `query QaBlogFind { blogs(first: 5, query: "handle:${HANDLE}") { nodes { id handle title commentPolicy articles(first: 20) { nodes { id handle title publishedAt isPublished image { url } } } } } products(first: 20, query: "status:active") { nodes { featuredMedia { preview { image { url width height } } } } } }`,
  createBlog: 'mutation QaBlogCreate($blog: BlogCreateInput!) { blogCreate(blog: $blog) { blog { id handle commentPolicy } userErrors { field message } } }',
  createArticle: 'mutation QaArticleCreate($article: ArticleCreateInput!) { articleCreate(article: $article) { article { id handle } userErrors { field message } } }',
  updateArticle: 'mutation QaArticleUpdate($id: ID!, $article: ArticleUpdateInput!) { articleUpdate(id: $id, article: $article) { article { id handle } userErrors { field message } } }',
  removeBlog: 'mutation QaBlogDelete($id: ID!) { blogDelete(id: $id) { deletedBlogId userErrors { field message } } }',
};

const BODY = `<p>This is a test article for theme checks. It holds the kinds of content a store owner can write.</p>
<h2>Start with one piece</h2><p>Pick one item you wear often, then build around it. <a href="/collections/all">See all products</a>.</p>
<h3>Three quick ideas</h3><ul><li>Change one layer at a time</li><li>Keep the colours close</li><li>Repeat what works</li></ul>
<ol><li>Try it on</li><li>Walk around</li><li>Decide tomorrow</li></ol>
<blockquote>Repeating an outfit can be a sign that you have found what suits you.</blockquote>
<table><thead><tr><th>Piece</th><th>Season</th><th>Care</th></tr></thead><tbody><tr><td>Linen shirt</td><td>Summer</td><td>Cold wash</td></tr><tr><td>Wool coat</td><td>Winter</td><td>Dry clean</td></tr></tbody></table>
<h2>Keep your favourites in rotation</h2><p>Swap the outer layer, adjust the proportions or wear an evening piece with something more relaxed.</p>`;

const WIDE = `<table><thead><tr>${Array.from({ length: 8 }, (_, i) => `<th>Column ${i + 1}</th>`).join('')}</tr></thead><tbody><tr>${Array.from({ length: 8 }, (_, i) => `<td>Long value ${i + 1}</td>`).join('')}</tr></tbody></table><p><iframe width="560" height="315" src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ"></iframe></p>`;

// J1 (newest) to J7 (oldest) of docs/tasks/blog-article.md section 2. image = index into the pictures found on the store, null = none
const ARTICLES = [
  { slug: 'one', title: 'QA J7: The oldest article', day: 1, image: 0, summary: 'Oldest article of the test blog.' },
  { slug: 'two', title: 'QA J6: Dressing <simply> & "well"', day: 4, image: 1, summary: 'Special characters in the title.', tags: ['one'] },
  { slug: 'three', title: 'QA J5: Table, video and a large image', day: 8, image: 2, summary: 'A longer summary. '.repeat(14).trim(), wide: true },
  { slug: 'four', title: 'QA J4: A very long title that keeps going so the card and the article page can be checked with many lines of text, 120', day: 12, image: 3, summary: 'Long title.' },
  { slug: 'five', title: 'QA J3: An article without a summary', day: 16, image: 4, summary: null },
  { slug: 'six', title: 'QA J2: An article without an image', day: 20, image: null, summary: 'This one has no featured image.' },
  { slug: 'seven', title: 'QA J1: The newest article', day: 24, image: 5, summary: 'Newest article of the test blog.' },
];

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
  console.error('Usage: node qa/qa-blog.mjs plan|create|delete');
  process.exit(2);
}
const found = run('find');
const existing = found.blogs.nodes.find((node) => node.handle === HANDLE);
const pictures = [...new Set(found.products.nodes.map((node) => node.featuredMedia?.preview?.image?.url).filter(Boolean))];
if (mode === 'plan') {
  console.log(existing ? `EXISTS ${existing.id} ${existing.commentPolicy}` : 'ABSENT', '| pictures on store:', pictures.length);
  for (const article of existing?.articles.nodes || []) console.log(article.publishedAt, article.isPublished, article.handle, article.image ? 'image' : 'no image');
} else if (mode === 'create') {
  if (!pictures.length) throw new Error('No product picture found to reuse');
  const blogId = existing?.id || run('createBlog', { blog: { title: 'QA Journal', handle: HANDLE, commentPolicy: 'AUTO_PUBLISHED' } }).blogCreate.blog.id;
  const have = new Map((existing?.articles.nodes || []).map((node) => [node.handle, node.id]));
  for (const item of ARTICLES) {
    const handle = `qa-article-${item.slug}`;
    const picture = item.image === null ? null : pictures[item.image % pictures.length];
    const large = item.wide ? `${WIDE}<p><img src="${picture}" alt="Large test picture" width="2000" height="2500"></p>` : '';
    const article = { handle, title: item.title, body: BODY + large, summary: item.summary ? `<p>${item.summary}</p>` : '', tags: ['qa-test', ...(item.tags || [])], publishDate: `2026-11-${String(item.day).padStart(2, '0')}T08:00:00Z` };
    if (picture) article.image = { url: picture, altText: `Test picture ${item.image + 1}` };
    else if (have.has(handle)) article.image = null;
    if (have.has(handle)) console.log('UPDATED', run('updateArticle', { id: have.get(handle), article }).articleUpdate.article.handle);
    else console.log('CREATED', run('createArticle', { article: { ...article, blogId, author: { name: 'QA Author' }, isPublished: true } }).articleCreate.article.handle);
  }
} else if (existing) {
  if (existing.articles.nodes.some((node) => !node.handle.startsWith('qa-article-'))) throw new Error('Blog holds articles this script did not create; delete stopped');
  run('removeBlog', { id: existing.id });
  console.log('DELETED', existing.id);
} else {
  console.log('ABSENT');
}
