# AI-Act & KR-AI-Basic-Act Compliance Gate (v1.0.0)

**100% Offline, Zero-Dependency Node 20 GitHub Action: Auto-Generate an AIBOM and Gate Pull Requests for EU AI Act (Art. 50 / Annex III) & South Korea AI Basic Act (인공지능 기본법) Compliance.**

- **Live Browser AIBOM & Compliance Simulator:** https://ontechnologyco.github.io/ai-act-compliance-gate/
- **Release `v1.0.0` (`@v1` tag ready):** https://github.com/OnTechnologyCo/ai-act-compliance-gate/releases/tag/v1.0.0

## Quickstart (GitHub Actions)
```yaml
name: AI Compliance Gate
on: [pull_request]

jobs:
  ai-act-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: OnTechnologyCo/ai-act-compliance-gate@v1
        with:
          target_dir: '.'
          fail_on_error: 'true'
```

## What It Checks (< 1 Second, Zero API Keys)
1. **AIBOM Discovery:** Scans `package.json`, `requirements.txt`, and `pyproject.toml` for OpenAI, Anthropic, Google Gemini, LangChain, LlamaIndex, MCP SDK, HuggingFace, and Ollama.
2. **EU AI Act Art. 50 & Korea AI Basic Act Art. 31 Transparency:** Verifies presence of `AI_DISCLOSURE.md`, `MODEL_CARD.md`, or `llms.txt` when AI SDKs are present.
3. **High-Risk / 고영향 AI Signal Detection:** Flags biometrics, credit scoring, hiring/resume screening, and medical diagnosis terms (EU Annex III / KR Art. 33).
4. **Hardcoded AI API Key Leak Guard:** Blocks OpenAI (`sk-`), Anthropic (`sk-ant-`), and Google (`AIza`) secrets in source files.
5. **Rich `GITHUB_STEP_SUMMARY` Markdown Report & Action Outputs (`score`, `grade`, `aibom_count`, `findings_count`).**
