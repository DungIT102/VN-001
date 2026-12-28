#!/usr/bin/env node
// stream-guard.mjs: hook PreToolUse cho công cụ Agent (người dùng "Đồng ý" 2026-12-28).
// Chặn giao việc cho agent của dự án khi lời giao không ghi "Luồng `<tên>`" của một luồng đang đăng ký
// trong tools/qa/.state/streams.json. Lý do: lead đã ba lần giao khi `streams.cjs claim` báo xung đột.
// Agent không có file ở .claude/agents (ví dụ web-fetch) thì bỏ qua.
// Chống nhầm lẫn, KHÔNG phải sandbox. Hook tự hỏng (không đọc được dữ liệu) thì cho qua, để không khóa việc.
// Thử: node tools/qa/stream-guard-test.cjs
import process from 'node:process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const stateFile = process.env.STREAMS_STATE || path.join(root, 'tools', 'qa', '.state', 'streams.json');

let raw = '';
for await (const chunk of process.stdin) raw += chunk;

let call;
let active;
try {
  call = JSON.parse(raw).tool_input;
  active = fs.existsSync(stateFile) ? Object.keys(JSON.parse(fs.readFileSync(stateFile, 'utf8'))) : [];
} catch (error) {
  process.stderr.write(`[stream-guard] không kiểm được, cho qua: ${error.message}\n`);
  process.exit(0);
}

const type = String(call?.subagent_type ?? '');
if (!/^[\w-]+$/.test(type) || !fs.existsSync(path.join(root, '.claude', 'agents', `${type}.md`))) process.exit(0);

const named = [...String(call.prompt ?? '').normalize('NFC').matchAll(/luồng:?\s+`([^`\s]+)`/giu)].map((match) => match[1]);
if (named.some((name) => active.includes(name))) process.exit(0);

const reason = named.length ? `luồng "${named.join('", "')}" chưa đăng ký` : 'lời giao không ghi "Luồng `<tên>`"';
process.stderr.write(`[stream-guard] CHẶN giao ${type}: ${reason}. Đang đăng ký: ${active.join(', ') || 'không có'}.\n`
  + 'Chạy `node tools/qa/streams.cjs claim <tên> …`, thấy "ĐƯỢC GIAO" rồi mới giao lại, dòng đầu lời giao ghi Luồng `<tên>`.\n');
process.exit(2);
