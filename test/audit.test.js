const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { audit, fixture } = require('../src/audit.js');

const copy = () => JSON.parse(JSON.stringify(fixture));
const counts = r => ({ total: r.total, passed: r.passed, critical: r.critical, warning: r.warning, unknown: r.unknown });
const wf = name => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'workflows', name), 'utf8'));
const node = (w, name) => w.nodes.find(n => n.name === name);
const auditSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'audit.js'), 'utf8');
const fnText = src => src.slice(src.indexOf('function audit('), src.indexOf('\nconst fixture'));

test('healthy baseline passes every check', () => {
  assert.deepEqual(counts(audit(copy())), { total: 15, passed: 15, critical: 0, warning: 0, unknown: 0 });
});

test('n8n demo scenario: 404, lost event, overspend', () => {
  const rows = copy();
  rows[0].status = 404; rows[1].event = false; rows[2].spend = 490;
  const r = audit(rows);
  assert.deepEqual(counts(r), { total: 15, passed: 12, critical: 2, warning: 1, unknown: 0 });
  assert.deepEqual(r.incidents.map(i => i.level), ['critical', 'critical', 'warning']);
});

test('missing evidence is unknown, never a pass', () => {
  const rows = copy();
  rows[0].status = null; rows[1].crm = undefined; rows[2].spend = NaN;
  assert.deepEqual(counts(audit(rows)), { total: 15, passed: 12, critical: 0, warning: 0, unknown: 3 });
});

test('missing UTMs are listed in the evidence', () => {
  const rows = copy();
  rows[2].url = 'https://example.com/?utm_source=linkedin';
  const i = audit(rows).incidents[0];
  assert.equal(i.level, 'warning');
  assert.equal(i.evidence, 'Missing: utm_medium, utm_campaign');
});

test('spend warns only above 120% of target', () => {
  const rows = copy();
  rows[0].spend = 540; rows[0].target = 450;          // exactly 120%
  assert.equal(audit(rows).warning, 0);
  rows[0].spend = 541;
  assert.equal(audit(rows).warning, 1);
});

test('n8n workflows carry the same rules as src/audit.js', () => {
  for (const [file, name] of [['sentinel-demo.n8n.json', 'Evaluate checks'], ['sentinel-live-starter.n8n.json', 'Evaluate live evidence']]) {
    assert.equal(fnText(node(wf(file), name).parameters.jsCode), fnText(auditSource), file);
  }
});

test('browser demo carries the same rules as src/audit.js', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(fnText(html), fnText(auditSource));
});

test('workflows are wired end to end', () => {
  for (const file of ['sentinel-demo.n8n.json', 'sentinel-live-starter.n8n.json']) {
    const w = wf(file);
    const targets = new Set(Object.values(w.connections).flatMap(c => c.main.flat().map(x => x.node)));
    for (const n of w.nodes) if (!n.type.endsWith('Trigger')) assert.ok(targets.has(n.name), `${file}: ${n.name} has no input`);
    assert.equal(w.active, false, `${file} must ship inactive`);
  }
});
