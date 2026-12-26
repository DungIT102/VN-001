/**
 * brief-map.cjs — bảng "đoạn luật → lớp" cho brief.cjs. CLAUDE.md chỉ còn lớp core từ 2026-12-26.
 *
 * Lớp: 'core'  luôn nạp (ở lại CLAUDE.md, hoặc ở lại file agent)
 *      'lead'  chỉ theme-lead (và git-branch-manager) cần
 *      'gone'  trùng nơi khác, gỡ được; `note` ghi bản nào ở lại
 *      <nhóm>  một hoặc nhiều nhóm việc trong MODULES
 * Mỗi mục khai lớp mặc định; `units` ghi đè cho đoạn bắt đầu bằng chuỗi đã cho (phải khớp đúng một đoạn).
 * Thêm mục hay file mới ở .claude/knowledge/rules/ mà quên khai ở đây: `brief.cjs check` báo FAIL.
 */
const themeLiquid = /^(sections|blocks|snippets)\/.*\.liquid$/;
const anyFile = (re) => ({ files }) => files.some(({ path }) => re.test(path));
const either = (...tests) => (ctx) => tests.some((test) => test(ctx));
const inTask = (re) => ({ text }) => re.test(text);

/** Nhóm việc: `when` xét file được sửa và chữ trong task; nghi ngờ thì khai rộng. */
const MODULES = {
  code: { title: 'Code theme nói chung', when: anyFile(/^(sections|blocks|snippets|assets|layout)\//) },
  css: { title: 'CSS', when: anyFile(/\.(liquid|css)$/) },
  naming: { title: 'Đặt tên', when: anyFile(/^(sections|blocks|snippets|assets)\//) },
  liquid: { title: 'Liquid, schema', when: anyFile(/\.liquid$/) },
  setting: { title: 'Setting cho merchant', when: either(anyFile(/^config\//), (ctx) => anyFile(/^(sections|blocks)\/.*\.liquid$/)(ctx) && inTask(/setting|preset|schema/i)(ctx)) },
  image: { title: 'Ảnh, LCP', when: (ctx) => anyFile(themeLiquid)(ctx) && inTask(/ảnh|image|logo|poster|LCP|sizes/i)(ctx) },
  data: { title: 'Dữ liệu không do theme viết', when: inTask(/escape|metafield|richtext|rich-text|URL|link|form|giỏ|cart|localStorage/i) },
  js: { title: 'JavaScript', when: anyFile(/^assets\/.*\.js$/) },
  place: { title: 'Vị trí file, locale', when: ({ files }) => files.some(({ path, isNew }) => isNew || /^locales\//.test(path)) },
  layout: { title: 'layout/theme.liquid', when: anyFile(/^layout\//) },
  test: { title: 'Mở trang, đo', when: ({ agent }) => /(auditor|qa)$/.test(agent) },
  plan: { title: 'Lập kế hoạch', when: ({ agent }) => agent === 'task-planner' },
  roadmap: { title: 'Lộ trình nhiều block', when: () => false },
  refactor: { title: 'Cụm refactor', when: ({ id }) => id.startsWith('refactor-') },
  design: { title: 'Nguồn setting và token', when: ({ agent }) => agent === 'figma-spec-analyst' },
};

const REVIEW = ['code', 'css', 'naming', 'liquid', 'setting', 'image', 'data', 'js', 'place', 'layout'];
/** Nhóm việc mà mỗi vai được nhận. Mảng rỗng: vai chỉ dùng CLAUDE.md và file agent. Thiếu vai nào ở .claude/agents: `brief.cjs check` báo FAIL. */
const ROLES = {
  'liquid-builder': ['code', 'naming', 'liquid', 'setting', 'image', 'data', 'place', 'layout'],
  'css-builder': ['code', 'css', 'naming', 'image', 'layout'],
  'js-builder': ['code', 'naming', 'js', 'data', 'place'],
  'code-reviewer': REVIEW,
  'task-planner': [...REVIEW, 'plan', 'refactor'],
  refactor: [...REVIEW, 'refactor'],
  'security-engineer': ['code', 'liquid', 'js', 'data', 'test'],
  'a11y-auditor': ['test'],
  'perf-auditor': ['test', 'image'],
  'functional-qa': ['test'],
  'design-fidelity-qa': ['test'],
  'compliance-auditor': ['test'],
  'figma-spec-analyst': ['design'],
  'doc-writer': [],
  'codebase-mapper': [],
  'git-branch-manager': [], // rules/lead.md và workflow.md: file agent đã bảo đọc
};

const s = (title, layer, note = '', units = {}) => ({ title, layer, note, units });

const PLANNER = '.claude/knowledge/rules/planner.md';
/** File luật chỉ dành cho một vai, dù nhóm việc khớp vai khác. */
const ONLY_FOR = { [PLANNER]: 'task-planner' };

const SOURCES = {
  'CLAUDE.md': [s('', 'core', 'luôn nạp')],
  '.claude/knowledge/rules/code.md': [
    s('# ', 'gone', 'đầu file'),
    s('## 0.5 ', 'code'),
    s('## 9. ', 'code', '', { '- **U2 Tái hiện': ['code', 'test'] }),
    s('## 13. ', 'code'),
  ],
  '.claude/knowledge/rules/setting.md': [
    s('# ', 'gone', 'đầu file'),
    s('## 0.2 ', ['setting', 'design']),
    s('## 4. ', ['css', 'setting', 'plan', 'design']),
  ],
  '.claude/knowledge/rules/naming.md': [
    s('# ', 'gone', 'đầu file'),
    s('## 5. ', 'naming'),
    s('### 5.1 ', 'naming'),
  ],
  '.claude/knowledge/rules/place.md': [
    s('# ', 'gone', 'đầu file'),
    s('## 2. ', 'place'),
    s('### Quy tắc thư mục', 'place'),
  ],
  '.claude/knowledge/rules/liquid.md': [
    s('# ', 'gone', 'đầu file'),
    s('## 3. ', 'layout'),
    s('## 7. ', 'liquid', '', { '- Mọi chuỗi hiển thị': ['liquid', 'js'], '- `product.variants` bị cắt': ['liquid', 'js'], '- Không hard-code `http(s)://`': ['liquid', 'js'] }),
    s('### 7 Ảnh', 'image'),
    s('### 7 Dữ liệu', 'data'),
    s('## 13. ', 'liquid', '', { '- **Schema `range`': ['liquid', 'setting'] }),
  ],
  '.claude/knowledge/rules/js.md': [
    s('# ', 'gone', 'đầu file'),
    s('## 7. ', 'js'),
  ],
  '.claude/knowledge/rules/test.md': [
    s('# ', 'gone', 'đầu file'),
    s('## 1. ', 'test'),
    s('## 9. ', ['plan', 'test']),
    s('## 12.3 ', 'test'),
    s('## 13. ', 'test'),
    s('## 14. ', 'test'),
  ],
  '.claude/knowledge/rules/plan.md': [
    s('# ', 'gone', 'đầu file'),
    s('## 9. ', 'plan'),
    s('## 14. ', 'plan'),
  ],
  '.claude/knowledge/rules/lead.md': [s('', 'lead', 'chỉ theme-lead, git-branch-manager')],
  '.claude/knowledge/rules/css.md': [
    s('# Luật CSS', 'gone', 'đầu file, chỉ để người đọc file'),
    s('## 3. ', 'css'),
    s('### Quy tắc từng thẻ', 'css', 'gộp với mục cùng tên ở css-builder.md'),
    s('### Khi cần CSS mà không phải của file mình', 'css'),
    s('## 6. ', 'css', '', { '- **Hiệu ứng: CSS trước': ['css', 'js'], '- Chuyển động: chỉ': ['css', 'js'] }),
    s('## 13. ', 'css'),
  ],
  [PLANNER]: [
    s('# ', 'gone', 'đầu file'),
    s('## Bẫy theo tầng', 'plan'),
    s('## Dữ kiện để lead', 'plan'),
    s('## AC khi có schema', 'setting'),
    s('## AC cho mọi task viết code', 'code'),
    s('## AC khi tạo file', 'place'),
    s('## AC khi có hành vi', 'js'),
    s('## AC khi có giao diện', 'liquid'),
    s('## Hạt giống AC', 'plan'),
    s('## Chế độ B', 'roadmap'),
    s('## Chế độ C', 'refactor'),
  ],
};

module.exports = { MODULES, ROLES, SOURCES, ONLY_FOR };
