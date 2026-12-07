# ProofPath — Diagnostic Multilingual AI Tutor & Mastery Proof Studio

> **HomeoHackathon · Problem Statement C3: A Tutor for Every Learner**  
> *"The best way to learn has always been a great personal tutor, and almost nobody has one. An AI tutor can find exactly where a learner is stuck, explain it in their language and at their level, and keep going until they understand. We want learning apps that prove people actually learned, not apps that only keep them busy."*

ProofPath replaces passive "click Next" lessons with a **Diagnostic → Socratic Repair → 3-Part Mastery Proof Gate** learning loop, paired with **live interactive mental-model labs**, **confidence calibration tracking**, and **verifiable Mastery Receipts**.

---

## Why ProofPath Stands Out

1. **Pinpoints the Exact Misconception First (Diagnostic Traps)**  
   Instead of dumping a generic textbook summary, every concept opens with a targeted diagnostic question designed to expose the #1 flawed mental model (e.g., *recursion = flat loop*, *base-rate neglect*, *WHERE killing LEFT JOIN NULL rows*, *additive percentages*, *learning-rate overshooting*).
2. **Your Language & Depth — Live Mid-Session**  
   Switch dynamically between **English**, **हिन्दी (Hindi)**, **Hinglish**, **தமிழ் (Tamil)**, and **Español**, plus **Intuitive (Everyday Analogy)**, **Practical (Step-by-Step)**, and **Rigorous (First-Principles)** — or click **Shift Explanation (`Analogy` / `Step Trace` / `First-Principles`)** whenever a concept still feels fuzzy.
3. **Interactive Mental-Model Labs (Right-Rail Workbench)**  
   Every built-in path includes a live tactile simulator alongside the tutor:
   - **Recursion & Call Stacks:** Live Call-Stack Frame Memory stacker (`n <= 0` safe vs `n == 0` StackOverflow crash).
   - **Bayes' Theorem & Base Rates:** 1,000-Person Prevalence & False-Positive Frequency Lab.
   - **SQL Joins & GROUP BY Logic:** Interactive `WHERE` vs `ON` clause row-survival simulator.
   - **Compound Growth & Real Returns:** Asymmetric Shock (`-50%` then `+50%` = `-25%`) visualizer.
   - **Gradient Descent & Learning Rates:** Live SVG Loss Valley parabola stepper showing convergence vs overshooting divergence.
4. **Confidence Calibration Detector (Dunning-Kruger Catcher)**  
   Learners set a quick **Confidence %** before answering. ProofPath detects **"High-Confidence Illusions"** (90% sure on a misconception) vs **"Underconfident Mastery"** and logs the calibration verdict directly onto the Mastery Receipt.
5. **3-Part Mastery Proof Gate (Proof Over Busywork)**  
   Next concepts remain locked until the learner passes **all three** rigorous checks:
   - **Feynman Teach-Back:** Explain cause-and-effect in plain words.
   - **Novel Transfer Challenge:** Solve an unseen numerical/code scenario.
   - **Spot the Flaw:** Diagnose why a plausible-sounding claim breaks on edge cases.
   Passing unlocks the next Concept Node and issues a **Verified Mastery Receipt** (downloadable `.md` report + printable certificate).
6. **Works Out-of-the-Box + Upgrades to Live Gemini 4 Hydrogen**  
   Ships with a deterministic **Offline Smart Demo Engine** (zero API key needed for judges to test immediately) and seamlessly upgrades to **Google Gemini (`gemini-4-hydrogen` via `@google/genai` Interactions API)**, **OpenAI**, or **Groq** — including live AI-generated curricula for **any custom topic**.

---

## Architecture

```
React + Vite Studio UI (Risograph Field-Notebook Aesthetic)
  ├── Left Rail: Concept Mastery Graph + Unlock Gates
  ├── Center: Diagnostic Socratic Tutor + Voice Input/TTS + Confidence Dial + Reframe Chips
  └── Right Rail: Interactive ConceptLab + Core Invariants + Verified Mastery Receipts
          │
          ▼  REST API (/api/session/start, /api/tutor/turn, /api/proof/evaluate)
Express + TypeScript Backend
  ├── tutorService.ts   (Session state, calibration scoring, unlock progression, receipt issuer)
  ├── llmProvider.ts    (Google Gemini 4 Hydrogen Interactions API / OpenAI / Groq / Demo)
  ├── demoEngine.ts     (Multilingual diagnostic & rubric engine for zero-key instant demos)
  └── subjects.ts       (5 rich multi-node curricula + dynamic custom-topic builder)
```

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure live LLM key in .env
cp .env.example .env
# Add GEMINI_API_KEY=... (or paste it inside the UI "Engine / Key" modal)

# 3. Run full-stack dev mode (API on :3001 + Vite UI on :5173)
npm run dev
```

### Verification & Production Build

```bash
npm run typecheck
npm test
npm run build
npm start
```

---

## 2-Minute Judge Demo Script

1. Open the app and select **Recursion & Call Stacks** (or switch topbar language to **Hinglish / हिन्दी**).
2. Click the wrong diagnostic option (*"It prints forever in an infinite loop using the same memory"*) with **Confidence 90%** → watch ProofPath flag a **High-Confidence Illusion** and pinpoint the exact stack-frame misconception.
3. Click **Buggy: n == 0 (-1)** in the **Call-Stack Memory Lab** on the right to see stack frames pile up into `STACK OVERFLOW`.
4. Answer the follow-up Socratic question, then open the **3-Step Mastery Proof Gate**, test a shallow 2-word answer (rejected!), then submit a full reasoned proof → earn your **Verified Mastery Receipt** and unlock **Node 2: Stack Frames & Unwinding**.
