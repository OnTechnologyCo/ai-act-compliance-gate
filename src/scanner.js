'use strict';

const fs = require('fs');
const path = require('path');

const AI_PACKAGES = [
  { name: 'openai', vendor: 'OpenAI', category: 'LLM SDK' },
  { name: '@anthropic-ai/sdk', vendor: 'Anthropic', category: 'LLM SDK' },
  { name: 'anthropic', vendor: 'Anthropic', category: 'LLM SDK' },
  { name: '@google/genai', vendor: 'Google', category: 'LLM SDK' },
  { name: 'google-generativeai', vendor: 'Google', category: 'LLM SDK' },
  { name: 'langchain', vendor: 'LangChain', category: 'Agent Framework' },
  { name: 'llamaindex', vendor: 'LlamaIndex', category: 'RAG Framework' },
  { name: '@modelcontextprotocol/sdk', vendor: 'MCP', category: 'Agent Protocol' },
  { name: 'transformers', vendor: 'HuggingFace', category: 'ML Model Runtime' },
  { name: 'ollama', vendor: 'Ollama', category: 'Local LLM Runtime' }
];

const HIGH_RISK_RE = /(?:biometric\w*|facial[_\s-]?recognition|credit[_\s-]?scor\w*|loan[_\s-]?approv\w*|resume[_\s-]?screen\w*|hiring[_\s-]?scor\w*|medical[_\s-]?diagnos\w*|\btriage\b|고영향\s*AI|생체인식|신용평가|채용\s*심사)/i;
const SECRET_RE = /\b(?:sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,})\b/g;

function scanManifestsAndText(files) {
  const aibom = [];
  const findings = [];
  let hasDisclosure = false;
  let hasPrivacy = false;

  const fileList = Array.isArray(files) ? files : [];
  for (const f of fileList) {
    const rel = String(f.path || '');
    const base = path.basename(rel).toLowerCase();
    const content = String(f.content || '');

    if (/^(ai_disclosure|model_card|ai-policy)\.md$/i.test(base) || base === 'llms.txt') {
      hasDisclosure = true;
    }
    if (/^privacy(_policy)?\.(md|html)$/i.test(base)) {
      hasPrivacy = true;
    }

    if (base === 'package.json' || base === 'requirements.txt' || base === 'pyproject.toml') {
      for (const pkg of AI_PACKAGES) {
        if (content.toLowerCase().includes(pkg.name.toLowerCase())) {
          if (!aibom.some((x) => x.name === pkg.name)) {
            aibom.push({ name: pkg.name, vendor: pkg.vendor, category: pkg.category, source: rel });
          }
        }
      }
    }

    SECRET_RE.lastIndex = 0;
    if (SECRET_RE.test(content)) {
      findings.push({
        severity: 'error',
        code: 'AI_API_KEY_LEAK',
        regulation: 'Security / GDPR Art. 32',
        file: rel,
        message: 'Hardcoded AI provider API key detected in ' + rel + '.'
      });
    }

    const hr = content.match(HIGH_RISK_RE);
    if (hr) {
      findings.push({
        severity: 'warning',
        code: 'HIGH_RISK_AI_DOMAIN',
        regulation: 'EU AI Act Annex III / KR AI Basic Act Art. 33',
        file: rel,
        message: 'High-risk AI domain signal ("' + hr[0] + '") detected in ' + rel + ' — document human oversight & risk assessment.'
      });
    }
  }

  if (aibom.length > 0 && !hasDisclosure) {
    findings.push({
      severity: 'error',
      code: 'MISSING_AI_DISCLOSURE',
      regulation: 'EU AI Act Art. 50 / KR AI Basic Act Art. 31',
      file: 'AI_DISCLOSURE.md',
      message: 'AI SDKs detected (' + aibom.map((a) => a.name).join(', ') + ') without AI_DISCLOSURE.md, MODEL_CARD.md, or llms.txt.'
    });
  }
  if (aibom.length > 0 && !hasPrivacy) {
    findings.push({
      severity: 'warning',
      code: 'MISSING_PRIVACY_POLICY',
      regulation: 'GDPR / Korea PIPA',
      file: 'PRIVACY_POLICY.md',
      message: 'Add PRIVACY_POLICY.md documenting AI prompt/data retention boundaries.'
    });
  }

  const penalty = findings.reduce((sum, x) => sum + (x.severity === 'error' ? 25 : 10), 0);
  const score = Math.max(0, 100 - penalty);
  const grade = score >= 85 ? 'A' : (score >= 70 ? 'B' : (score >= 50 ? 'C' : 'F'));

  return { score, grade, aibom, findings, hasDisclosure, hasPrivacy };
}

function collectRepoFiles(targetDir) {
  const results = [];
  const skip = new Set(['node_modules', '.git', 'dist', 'build', '.next']);
  function walk(dir, depth) {
    if (depth > 3 || results.length > 150) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }
    for (const ent of entries) {
      if (skip.has(ent.name)) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full, depth + 1);
      } else if (/\.(json|txt|toml|md|html|js|ts|py)$/i.test(ent.name)) {
        try {
          const stat = fs.statSync(full);
          if (stat.size <= 150000) {
            results.push({ path: path.relative(targetDir, full), content: fs.readFileSync(full, 'utf8') });
          }
        } catch (_) {}
      }
    }
  }
  walk(targetDir, 0);
  return results;
}

function formatStepSummary(report) {
  const lines = [
    '## AI-Act & KR-AI-Basic-Act Compliance Gate Report',
    '',
    '- **Compliance Score:** `' + report.score + '/100` (Grade **' + report.grade + '**)',
    '- **Detected AI Components (AIBOM):** ' + report.aibom.length,
    '- **Findings:** ' + report.findings.length,
    ''
  ];
  if (report.aibom.length) {
    lines.push('### AIBOM Components', '| Package | Vendor | Category | Source |', '| --- | --- | --- | --- |');
    for (const a of report.aibom) lines.push('| `' + a.name + '` | ' + a.vendor + ' | ' + a.category + ' | `' + a.source + '` |');
    lines.push('');
  }
  if (report.findings.length) {
    lines.push('### Compliance Findings', '| Severity | Code | Regulation | Details |', '| --- | --- | --- | --- |');
    for (const f of report.findings) lines.push('| ' + f.severity.toUpperCase() + ' | `' + f.code + '` | ' + f.regulation + ' | ' + f.message + ' |');
  } else {
    lines.push('No compliance violations detected.');
  }
  return lines.join('\n') + '\n';
}

module.exports = { scanManifestsAndText, collectRepoFiles, formatStepSummary };
