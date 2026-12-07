'use strict';

const assert = require('assert');
const scanner = require('../src/scanner');

const risky = scanner.scanManifestsAndText([
  { path: 'package.json', content: '{"dependencies":{"openai":"^4.0.0","@modelcontextprotocol/sdk":"^1.0.0"}}' },
  { path: 'src/app.js', content: 'const k = "sk-proj-1234567890abcdefghijklmnop"; // resume screening model' }
]);

assert.strictEqual(risky.aibom.length, 2);
assert.ok(risky.findings.some((f) => f.code === 'AI_API_KEY_LEAK'));
assert.ok(risky.findings.some((f) => f.code === 'HIGH_RISK_AI_DOMAIN'));
assert.ok(risky.findings.some((f) => f.code === 'MISSING_AI_DISCLOSURE'));
assert.ok(risky.score < 50);

const compliant = scanner.scanManifestsAndText([
  { path: 'package.json', content: '{"dependencies":{"@anthropic-ai/sdk":"^0.30.0"}}' },
  { path: 'AI_DISCLOSURE.md', content: '# AI Disclosure' },
  { path: 'PRIVACY_POLICY.md', content: '# Privacy Policy' }
]);
assert.strictEqual(compliant.score, 100);
assert.strictEqual(compliant.grade, 'A');

const md = scanner.formatStepSummary(risky);
assert.ok(md.includes('AI-Act & KR-AI-Basic-Act Compliance Gate Report'));

console.log('AI_ACT_GATE_TESTS_PASSED:', JSON.stringify({ riskyScore: risky.score, compliantScore: compliant.score }));
