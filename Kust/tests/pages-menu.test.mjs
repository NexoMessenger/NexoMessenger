import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const dist = path.resolve('dist');

test('GitHub Pages build hides the multiplayer menu before JavaScript starts', () => {
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  assert.match(html, /<body[^>]*data-offline-only="true"/);

  const cssPath = html.match(/href="([^"]+\.css)"/)?.[1];
  assert.ok(cssPath, 'built HTML links a stylesheet');
  const css = fs.readFileSync(path.join(dist, cssPath.replace(/^\.\//, '')), 'utf8');
  assert.match(css, /body\[data-offline-only=true\] \.menu-nav[^{}]*\{display:none\}/);
  assert.match(css, /body\[data-offline-only=true\] #menu-servers\{display:none\}/);
});
