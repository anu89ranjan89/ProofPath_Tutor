<p align="center">
  <img src="./docs/banner.svg" alt="ProofPath — Diagnostic AI Tutor & Mastery Proof Studio" width="100%" />
</p>

Most AI tutors are polite answer machines. You ask a question, they print five paragraphs, you nod along, and ten minutes later you still miss the problem on your own.

**ProofPath** flips that loop for **HomingoHackathon Track C3 (A Tutor for Every Learner)**:

1. **Find where you are actually stuck** — every unit opens with a diagnostic trap designed to trigger the most common mental-model bug before explaining anything.
2. **Repair in your language and depth** — switch mid-session between English, हिन्दी, Hinglish, தமிழ், and Español, change explanation depth (`Intuitive`, `Practical`, `Rigorous`), or hit `Analogy` / `Step Trace` / `First-Principles` if a step still feels fuzzy.
3. **Prove you learned before moving on** — the next concept stays locked until you pass a 3-part Mastery Proof Gate (`Teach-Back`, `Novel Transfer`, and `Spot-the-Flaw`) and earn a receipt comparing your baseline score and stated confidence against your verified score.

---

##Demo 


## Inside the Repository (File Map)

<p align="center">
  <img src="./docs/file-map.svg" alt="ProofPath repository file map with multicolor arrows" width="100%" />
</p>

---

## What Happens in a Typical Session

| Step | What most learning apps do | What ProofPath does |
| --- | --- | --- |
| **Start** | Opens with a generic summary or video | Asks a trap question (e.g., *"99% accurate test on a 1-in-1,000 disease — what are the real odds?"*) |
| **Stuck point** | Gives the final answer immediately | Flags the exact flaw (`base-rate neglect`) and records a calibration warning if you were 90% sure |
| **Practice** | Multiple-choice busywork | Live interactive lab on the right rail (Call-Stack memory, 1,000-person Bayes grid, SQL `WHERE` vs `ON` filter, Compound shock bars, Gradient Descent parabola) |
| **Completion** | "Lesson complete!" | Locked behind **Feynman Teach-Back + Novel Transfer + Spot-the-Flaw**; shallow 1-line answers are rejected |
| **Output** | Streak counter | Exportable `.md` Mastery Receipt + printable certificate with `Baseline → Verified` delta |

---

## Run Locally

```bash
npm install
npm run dev
```

- Frontend runs on `http://localhost:5173` and proxies API calls to Express on `http://localhost:3001`.
- Works out of the box in **Offline Smart Demo** mode with zero API keys so anyone cloning the repo can test the full flow immediately.
- To enable live LLM tutoring and custom-topic path generation, copy `.env.example` to `.env` and add a `GEMINI_API_KEY` (uses `@google/genai` with `gemini-4-hydrogen`), `OPENAI_API_KEY`, or `GROQ_API_KEY` — or paste a key directly inside the **Engine / Key** modal in the header.

### Production Build & Tests

```bash
npm run typecheck
npm test
npm run build
npm start
```

---

## Quick 90-Second Demo Walkthrough

1. On the landing screen, test the **5-Second Diagnostic Trap** on the hero or inspect the tilted sample Mastery Receipt on the right.
2. Click **Recursion & Call Stacks** (try switching the language dropdown to **Hinglish** or **हिन्दी**).
3. Pick the wrong intuition (*"It prints forever in an infinite loop using the same memory"*) with Confidence at `80%+` — ProofPath catches the **high-confidence illusion** and maps the stack-frame misconception in a Before/After diff card.
4. Click **Buggy: n == 0 (-1)** inside the right-rail **Call-Stack Memory** lab to watch frames overflow.
5. Answer the follow-up Socratic check, open **Open Proof Gate**, test a short 2-word answer (rejected), then click **Sample Mastery Fill** or write your own proof to unlock Node 2 and generate your receipt.
