import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../server/index.js";
import {
  createSession,
  evaluateProofSubmission,
  handleTutorTurn,
} from "../server/tutorService.js";

test("session starts with diagnostic probe and locked dependent nodes", async () => {
  const session = await createSession({
    subjectId: "recursion",
    language: "en",
    level: "intuitive",
  });

  assert.equal(session.nodes.length, 3);
  assert.equal(session.nodes[0].status, "diagnosing");
  assert.equal(session.nodes[1].status, "locked");
  assert.equal(session.turns[0].stageTag, "diagnostic");
});

test("diagnoses high-confidence misconception and flags calibration illusion", async () => {
  const session = await createSession({
    subjectId: "bayes",
    language: "hinglish",
    level: "practical",
  });

  const turn = await handleTutorTurn({
    sessionId: session.sessionId,
    message: "99% — the test itself is 99% accurate.",
    confidence: 95,
  });

  assert.equal(turn.tutorTurn.stageTag, "misconception_found");
  assert.ok(turn.tutorTurn.detectedMisconception);
  assert.ok(turn.tutorTurn.calibrationNote?.includes("High-confidence illusion"));
  assert.equal(turn.session.nodes[0].status, "stuck");
});

test("reframeMode adapts explanation without breaking session state", async () => {
  const session = await createSession({
    subjectId: "gradient-descent",
    language: "en",
    level: "intuitive",
  });

  const turn = await handleTutorTurn({
    sessionId: session.sessionId,
    message: "Explain with an everyday analogy",
    reframeMode: "analogy",
    confidence: 40,
  });

  assert.equal(turn.tutorTurn.stageTag, "scaffolding");
  assert.match(turn.tutorTurn.content, /Analogy/i);
});

test("Proof Gate rejects shallow answers and passes causal mastery, unlocking next node", async () => {
  const session = await createSession({
    subjectId: "recursion",
    language: "en",
    level: "intuitive",
  });

  await handleTutorTurn({
    sessionId: session.sessionId,
    message: "Each call pushes a new stack frame until the call stack overflows.",
    confidence: 80,
  });

  const shallow = await evaluateProofSubmission({
    sessionId: session.sessionId,
    conceptId: session.nodes[0].id,
    feynmanAnswer: "it stops",
    transferAnswer: "idk",
    flawAnswer: "buggy",
    confidence: 85,
  });

  assert.equal(shallow.passed, false);
  assert.ok(shallow.missingGaps.length >= 2);

  const thorough = await evaluateProofSubmission({
    sessionId: session.sessionId,
    conceptId: session.nodes[0].id,
    feynmanAnswer:
      "A base case is the stopping condition that returns a direct value without calling itself again, because every recursive step must shrink toward that halting boundary.",
    transferAnswer:
      "If mystery(n) only checks n === 1 and subtracts 2, it works for positive odd integers because they hit 1, but even or negative inputs skip past 1 and cause a stack overflow.",
    flawAnswer:
      "The claim is wrong because checking n == 0 fails when n starts negative or skips over 0; stack frames keep accumulating until memory runs out.",
    confidence: 85,
  });

  assert.equal(thorough.passed, true);
  assert.ok(thorough.receipt);
  assert.equal(thorough.receipt.conceptId, "base-case");
  assert.ok(thorough.receipt.delta > 0);
  assert.equal(thorough.session.nodes[0].status, "proven");
  assert.equal(thorough.session.nodes[1].status, "diagnosing");
});

test("Express API health and subjects endpoints respond cleanly", async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    const health = (await healthRes.json()) as { ok: boolean; languages: string[] };
    assert.equal(health.ok, true);
    assert.ok(health.languages.includes("hinglish"));

    const subjRes = await fetch(`http://127.0.0.1:${port}/api/subjects`);
    const subj = (await subjRes.json()) as { subjects: Array<{ id: string }> };
    assert.equal(subj.subjects.length, 5);
  } finally {
    server.close();
  }
});
