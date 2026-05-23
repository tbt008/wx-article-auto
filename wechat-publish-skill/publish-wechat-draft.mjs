#!/usr/bin/env node

const args = parseArgs(process.argv.slice(2));
const command = process.argv[2];
const backend = args.backend ?? 'http://localhost:8080';

if (!command || !['list', 'publish'].includes(command)) {
  console.error('Usage: node publish-wechat-draft.mjs list --keyword "关键词"');
  console.error('   or: node publish-wechat-draft.mjs publish --article-id art_xxx');
  process.exit(1);
}

let response;
if (command === 'list') {
  const query = args.keyword ? `?keyword=${encodeURIComponent(args.keyword)}` : '';
  response = await fetch(`${backend}/api/agent/articles${query}`);
} else {
  if (!args['article-id']) {
    console.error('Missing --article-id');
    process.exit(1);
  }
  response = await fetch(`${backend}/api/agent/articles/${args['article-id']}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      accountId: args['account-id'] ?? '',
      templateId: args['template-id'] ?? '',
      thumbMediaId: args['thumb-media-id'] ?? '',
    }),
  });
}

const payload = await response.json();
if (!payload.success) {
  console.error(`Publish failed: ${payload.message}`);
  process.exit(1);
}

console.log(JSON.stringify(payload.data, null, 2));

function parseArgs(values) {
  const result = {};
  for (let index = 0; index < values.length; index += 1) {
    const key = values[index];
    if (!key.startsWith('--')) continue;
    result[key.slice(2)] = values[index + 1];
    index += 1;
  }
  return result;
}
