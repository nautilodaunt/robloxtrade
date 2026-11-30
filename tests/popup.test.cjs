const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');

test('popup detects withheld profile access and requests it from the grant button', async () => {
  const dom = new JSDOM(fs.readFileSync('src/popup.html', 'utf8'), { runScripts: 'outside-only' });
  let profileAccess = false;
  const requested = [];
  const checks = [];
  dom.window.chrome = {
    permissions: {
      contains: async ({ origins }) => {
        checks.push(Array.from(origins));
        return !origins.includes('https://www.rolimons.com/*') || profileAccess;
      },
      request: async ({ origins }) => {
        requested.push(Array.from(origins));
        profileAccess = true;
        return true;
      }
    },
    runtime: {
      getManifest: () => ({ version: 'test' }),
      sendMessage: async () => ({ ok: true, items: {}, state: { enabled: false } })
    },
    tabs: {
      query: async () => [{ id: 1 }],
      sendMessage: async () => { throw new Error('No page script'); }
    }
  };
  try {
    dom.window.eval(fs.readFileSync('src/popup.js', 'utf8'));
    await new Promise(resolve => setImmediate(resolve));
    const button = dom.window.document.getElementById('grant');
    assert.equal(button.hidden, false);
    assert.match(dom.window.document.getElementById('access-status').textContent, /item history and player profiles/);
    button.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(button.hidden, true);
    assert.equal(dom.window.document.getElementById('access-status').hidden, true);
    assert.equal(requested.length, 1);
    assert.ok(requested[0].includes('https://www.rolimons.com/*'));
    assert.deepEqual(requested[0], checks[0]);
    const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
    for (const origin of requested[0]) assert.ok(manifest.host_permissions.includes(origin));
  } finally {
    dom.window.close();
  }
});
