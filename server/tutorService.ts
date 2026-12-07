import crypto from "node:crypto";
import {
  ChatTurn,
  ConceptNode,
  LanguageCode,
  LearnerLevel,
  LearningSession,
  MasteryReceipt,
  ProofEvaluationResult,
  ProofSubmission,
  ProviderMode,
  ReframeMode,
  RuntimeOverride,
  SubjectTemplate,
  TutorTurnResponse,
} from "../shared/types.js";
import {
  runDemoProofEvaluation,
  runDemoTutorTurn,
  StructuredProofDecision,
  StructuredTutorDecision,
} from "./demoEngine.js";
import { generateStructuredJSON, resolveProvider } from "./llmProvider.js";
import { buildCustomSubject, createInitialNodes, SUBJECTS } from "./subjects.js";

const sessions = new Map<string, LearningSession>();

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: "English",
  hi: "Hindi (Devanagari script)",
  hinglish:
    "Hinglish (conversational Hindi written in Latin script mixed naturally with English technical terms)",
  ta: "Tamil (Tamil script)",
  es: "Spanish",
};

const LEVEL_LABELS: Record<LearnerLevel, string> = {
  intuitive: "Beginner / Intuitive (use everyday analogies, zero unexplained jargon)",
  practical:
    "Applied / Practical (use concrete traces, real-world workflows, and step-by-step checks)",
  rigorous:
    "Rigorous / First-Principles (be mathematically/technically precise and probe boundary edge cases)",
};

const REFRAME_INSTRUCTIONS: Record<ReframeMode, string> = {
  analogy: "Re-explain using a vivid everyday physical analogy with zero jargon.",
  trace: "Re-explain using a concrete step-by-step worked trace with real numbers or state.",
  first_principles: "Re-explain from first principles by deriving why the invariant must hold.",
};

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

function getNextNodeDiagnosticQuestion(node: ConceptNode, language: LanguageCode): string {
  const prefixByLang: Record<LanguageCode, string> = {
    en: `Unlocked next concept: **${node.title}**! Quick diagnostic before explaining: `,
    hi: `अगला विषय खुला: **${node.title}**! समझाने से पहले एक छोटा जाँच सवाल: `,
    hinglish: `Next concept unlock hua: **${node.title}**! Samjhane se pehle ek quick diagnostic check: `,
    ta: `அடுத்த தலைப்பு திறக்கப்பட்டது: **${node.title}**! விளக்குவதற்கு முன் ஒரு சிறு சோதனை: `,
    es: `Siguiente concepto desbloqueado: **${node.title}**. Diagnóstico rápido antes de explicar: `,
  };
  return `${prefixByLang[language]}In your own words, what do you think happens with **${node.summary}** — or where does it feel fuzzy?`;
}

export function getSession(sessionId: string): LearningSession | undefined {
  return sessions.get(sessionId);
}

const CUSTOM_BLUEPRINT_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    initialDiagnosticQuestion: { type: "string" },
    quickReplies: { type: "array", items: { type: "string" } },
    nodes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          summary: { type: "string" },
          invariants: { type: "array", items: { type: "string" } },
          feynmanPrompt: { type: "string" },
          transferPrompt: { type: "string" },
          flawPrompt: { type: "string" },
          buggyClaim: { type: "string" },
          flawHint: { type: "string" },
        },
        required: [
          "id",
          "title",
          "summary",
          "invariants",
          "feynmanPrompt",
          "transferPrompt",
          "flawPrompt",
          "buggyClaim",
          "flawHint",
        ],
      },
    },
  },
  required: ["initialDiagnosticQuestion", "quickReplies", "nodes"],
};

interface GeneratedBlueprint {
  initialDiagnosticQuestion: string;
  quickReplies: string[];
  nodes: Array<{
    id: string;
    title: string;
    summary: string;
    invariants: string[];
    feynmanPrompt: string;
    transferPrompt: string;
    flawPrompt: string;
    buggyClaim: string;
    flawHint: string;
  }>;
}

async function generateLiveCustomTemplate(
  topic: string,
  language: LanguageCode,
  level: LearnerLevel,
  runtimeOverride?: RuntimeOverride
): Promise<SubjectTemplate> {
  const fallback = buildCustomSubject(topic);
  const provider = resolveProvider(runtimeOverride);
  if (provider.mode === "demo") return fallback;

  try {
    const bp = await generateStructuredJSON<GeneratedBlueprint>({
      provider,
      systemInstruction: [
        "You design a 2-node diagnostic mastery curriculum for ProofPath.",
        `Target language: ${LANGUAGE_LABELS[language]}.`,
        `Target level: ${LEVEL_LABELS[level]}.`,
        "Create a sharp diagnostic trap question that reveals a common misconception (not trivia) plus 2 sequential concept nodes with crisp invariants and 3-part Proof Gate challenges.",
      ].join("\n"),
      userPrompt: `Topic: ${topic}`,
      jsonSchema: CUSTOM_BLUEPRINT_SCHEMA,
    });

    if (!Array.isArray(bp.nodes) || bp.nodes.length === 0) return fallback;

    return {
      id: "custom",
      title: topic.trim() || fallback.title,
      category: "Custom AI Path",
      tagline: `Live diagnostic & mastery proof curriculum for ${topic.trim()}.`,
      estimatedMinutes: 8,
      initialDiagnosticQuestion: bp.initialDiagnosticQuestion || fallback.initialDiagnosticQuestion,
      quickReplies: bp.quickReplies?.slice(0, 3) ?? fallback.quickReplies,
      nodes: bp.nodes.slice(0, 3).map((n, idx) => ({
        id: n.id || `custom-node-${idx + 1}`,
        title: n.title || `${idx + 1}. ${topic}`,
        summary: n.summary,
        prerequisites: idx === 0 ? [] : [bp.nodes[idx - 1].id || `custom-node-${idx}`],
        invariants: n.invariants?.slice(0, 3) ?? fallback.nodes[0].invariants,
        proofChallenge: {
          feynmanPrompt: n.feynmanPrompt,
          transferPrompt: n.transferPrompt,
          flawPrompt: n.flawPrompt,
          buggyClaim: n.buggyClaim,
          flawHint: n.flawHint,
        },
      })),
    };
  } catch (err) {
    console.warn("Live custom blueprint generation fallback:", err);
    return fallback;
  }
}

export async function createSession(params: {
  subjectId: string;
  customTopic?: string;
  language?: LanguageCode;
  level?: LearnerLevel;
  runtimeOverride?: RuntimeOverride;
}): Promise<LearningSession> {
  const language: LanguageCode = params.language ?? "en";
  const level: LearnerLevel = params.level ?? "intuitive";

  const template =
    params.subjectId === "custom"
      ? await generateLiveCustomTemplate(
          params.customTopic ?? "Custom Concept",
          language,
          level,
          params.runtimeOverride
        )
      : SUBJECTS.find((s) => s.id === params.subjectId) ?? SUBJECTS[0];

  const nodes = createInitialNodes(template);
  const firstNode = nodes[0];

  const introByLang: Record<LanguageCode, string> = {
    en: template.initialDiagnosticQuestion,
    hi: `[हिन्दी मोड] ${template.initialDiagnosticQuestion}\n(आप हिंदी में जवाब दे सकते हैं!)`,
    hinglish: `[Hinglish Mode] ${template.initialDiagnosticQuestion}\n(Aap Hinglish mein apna logic likh sakte hain!)`,
    ta: `[தமிழ்] ${template.initialDiagnosticQuestion}\n(நீங்கள் தமிழில் பதிலளிக்கலாம்!)`,
    es: `[Modo Español] ${template.initialDiagnosticQuestion}\n(¡Puedes responder en español!)`,
  };

  const session: LearningSession = {
    sessionId: makeId("sess"),
    subjectId: template.id,
    subjectTitle: template.title,
    customTopic: params.customTopic,
    language,
    level,
    activeConceptId: firstNode.id,
    nodes,
    turns: [
      {
        id: makeId("turn"),
        role: "tutor",
        content: introByLang[language],
        timestamp: new Date().toISOString(),
        stageTag: "diagnostic",
        conceptId: firstNode.id,
        quickReplies: template.quickReplies,
      },
    ],
    receipts: [],
    turnCount: 0,
    createdAt: new Date().toISOString(),
  };

  sessions.set(session.sessionId, session);
  return session;
}

const TUTOR_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    reply: { type: "string" },
    stageTag: {
      type: "string",
      enum: ["diagnostic", "misconception_found", "scaffolding", "ready_for_proof"],
    },
    detectedMisconception: {
      type: ["object", "null"],
      properties: {
        id: { type: "string" },
        label: { type: "string" },
        explanation: { type: "string" },
      },
      required: ["id", "label", "explanation"],
    },
    misconceptionResolved: { type: "boolean" },
    masteryDelta: { type: "number" },
    readyForProof: { type: "boolean" },
    quickReplies: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["reply", "stageTag", "masteryDelta", "readyForProof", "quickReplies"],
};

const PROOF_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    feynmanScore: { type: "number" },
    transferScore: { type: "number" },
    flawDetectionScore: { type: "number" },
    invariantsHit: { type: "array", items: { type: "string" } },
    missingGaps: { type: "array", items: { type: "string" } },
    feedback: { type: "string" },
  },
  required: [
    "feynmanScore",
    "transferScore",
    "flawDetectionScore",
    "invariantsHit",
    "missingGaps",
    "feedback",
  ],
};

export async function handleTutorTurn(params: {
  sessionId: string;
  message: string;
  confidence?: number;
  reframeMode?: ReframeMode;
  language?: LanguageCode;
  level?: LearnerLevel;
  runtimeOverride?: RuntimeOverride;
}): Promise<TutorTurnResponse> {
  const session = sessions.get(params.sessionId);
  if (!session) {
    throw new Error("Session not found.");
  }

  if (params.language) session.language = params.language;
  if (params.level) session.level = params.level;

  const activeNode =
    session.nodes.find((n) => n.id === session.activeConceptId) ?? session.nodes[0];

  const confidence =
    typeof params.confidence === "number"
      ? Math.max(0, Math.min(100, Math.round(params.confidence)))
      : undefined;

  if (confidence !== undefined) {
    activeNode.lastConfidence = confidence;
  }

  const learnerTurn: ChatTurn = {
    id: makeId("turn"),
    role: "learner",
    content: params.message.trim(),
    confidence,
    timestamp: new Date().toISOString(),
    conceptId: activeNode.id,
  };
  session.turns.push(learnerTurn);
  session.turnCount += 1;

  const provider = resolveProvider(params.runtimeOverride);
  let decision: StructuredTutorDecision;
  let modeUsed: ProviderMode = provider.mode;

  if (provider.mode !== "demo") {
    try {
      const historySnippet = session.turns
        .slice(-6)
        .map((t) => `${t.role.toUpperCase()}: ${t.content}`)
        .join("\n");

      const systemInstruction = [
        "You are ProofPath, a world-class diagnostic personal tutor.",
        `Target Language: ${LANGUAGE_LABELS[session.language]}. Write 'reply' and 'quickReplies' strictly in this language.`,
        `Target Level: ${LEVEL_LABELS[session.level]}.`,
        params.reframeMode ? `MODALITY OVERRIDE: ${REFRAME_INSTRUCTIONS[params.reframeMode]}` : "",
        "Your mission:",
        "1. Pinpoint the EXACT misconception if the learner is wrong or confused (set stageTag='misconception_found' and populate detectedMisconception).",
        "2. Do NOT just give a long lecture. Give a concise, crystal-clear targeted micro-explanation + ONE Socratic check question.",
        "3. Keep going until the learner demonstrates they understand the core invariants; only set readyForProof=true and stageTag='ready_for_proof' when they clearly grasp the concept.",
        "4. Never reveal answers to the Proof Gate ahead of time.",
      ]
        .filter(Boolean)
        .join("\n");

      const userPrompt = [
        `Subject: ${session.subjectTitle}`,
        `Active Concept: ${activeNode.title} (${activeNode.summary})`,
        `Core Invariants:\n- ${activeNode.invariants.join("\n- ")}`,
        `Current Node Status: ${activeNode.status}, Current Mastery: ${activeNode.masteryScore}/100`,
        confidence !== undefined ? `Learner Stated Confidence: ${confidence}%` : "",
        `Recent Conversation:\n${historySnippet}`,
        `Latest Learner Message: ${params.message}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      decision = await generateStructuredJSON<StructuredTutorDecision>({
        provider,
        systemInstruction,
        userPrompt,
        jsonSchema: TUTOR_SCHEMA,
      });
    } catch (err) {
      console.warn("Live LLM fallback to demo engine:", err);
      decision = runDemoTutorTurn(session, params.message, activeNode, params.reframeMode);
      modeUsed = "demo";
    }
  } else {
    decision = runDemoTutorTurn(session, params.message, activeNode, params.reframeMode);
  }

  if (activeNode.baselineScore === null) {
    activeNode.baselineScore = decision.detectedMisconception ? 25 : 45;
  }

  let calibrationNote: string | undefined;
  if (decision.detectedMisconception) {
    activeNode.diagnosedMisconception = {
      id: decision.detectedMisconception.id,
      label: decision.detectedMisconception.label,
      explanation: decision.detectedMisconception.explanation,
      resolved: false,
      detectedAtTurn: session.turnCount,
      confidenceAtDetection: confidence,
    };
    activeNode.status = "stuck";
    if (confidence !== undefined && confidence >= 75) {
      calibrationNote = `High-confidence illusion caught (${confidence}% sure, misconception found)`;
    }
  } else if (decision.readyForProof) {
    activeNode.status = "ready_for_proof";
    if (activeNode.diagnosedMisconception && decision.misconceptionResolved !== false) {
      activeNode.diagnosedMisconception.resolved = true;
    }
    if (confidence !== undefined && confidence <= 45) {
      calibrationNote = `Underconfident insight (${confidence}% sure, reasoning holds!)`;
    }
  } else {
    activeNode.status = "scaffolding";
  }

  const maxPreProofScore = decision.readyForProof ? 78 : 68;
  activeNode.masteryScore = Math.min(
    maxPreProofScore,
    Math.max(activeNode.masteryScore, activeNode.baselineScore ?? 25) +
      Math.max(0, Math.round(decision.masteryDelta))
  );
  if (activeNode.masteryScore > maxPreProofScore) {
    activeNode.masteryScore = maxPreProofScore;
  }

  const tutorTurn: ChatTurn = {
    id: makeId("turn"),
    role: "tutor",
    content: decision.reply,
    timestamp: new Date().toISOString(),
    calibrationNote,
    stageTag: decision.stageTag,
    conceptId: activeNode.id,
    detectedMisconception: decision.detectedMisconception?.label,
    quickReplies: decision.quickReplies ?? [],
  };
  session.turns.push(tutorTurn);

  return { session, tutorTurn, modeUsed };
}

export async function evaluateProofSubmission(
  submission: ProofSubmission
): Promise<ProofEvaluationResult> {
  const session = sessions.get(submission.sessionId);
  if (!session) {
    throw new Error("Session not found.");
  }

  if (submission.language) session.language = submission.language;
  if (submission.level) session.level = submission.level;

  const node = session.nodes.find((n) => n.id === submission.conceptId);
  if (!node) {
    throw new Error("Concept node not found.");
  }

  const provider = resolveProvider(submission.runtimeOverride);
  let evalDecision: StructuredProofDecision;
  let modeUsed: ProviderMode = provider.mode;

  if (provider.mode !== "demo") {
    try {
      const systemInstruction = [
        "You are ProofPath's strict Mastery Verification Examiner.",
        `Feedback language: ${LANGUAGE_LABELS[session.language]}.`,
        "Evaluate the learner's 3-part Mastery Proof honestly against the concept invariants.",
        "Do NOT give high scores for vague, 1-phrase, or buzzword-only answers. Require genuine causal understanding.",
        "Score each of feynmanScore, transferScore, flawDetectionScore from 0 to 100.",
      ].join("\n");

      const userPrompt = [
        `Concept: ${node.title}`,
        `Core Invariants:\n- ${node.invariants.join("\n- ")}`,
        `1) Feynman Teach-Back Prompt: ${node.proofChallenge.feynmanPrompt}\nLearner Answer: ${submission.feynmanAnswer}`,
        `2) Transfer Prompt: ${node.proofChallenge.transferPrompt}\nLearner Answer: ${submission.transferAnswer}`,
        `3) Spot-the-Flaw Claim: ${node.proofChallenge.buggyClaim}\nLearner Answer: ${submission.flawAnswer}`,
      ].join("\n\n");

      evalDecision = await generateStructuredJSON<StructuredProofDecision>({
        provider,
        systemInstruction,
        userPrompt,
        jsonSchema: PROOF_SCHEMA,
      });
    } catch (err) {
      console.warn("Live LLM proof evaluation fallback to demo engine:", err);
      evalDecision = runDemoProofEvaluation(
        node,
        submission.feynmanAnswer,
        submission.transferAnswer,
        submission.flawAnswer,
        session.language
      );
      modeUsed = "demo";
    }
  } else {
    evalDecision = runDemoProofEvaluation(
      node,
      submission.feynmanAnswer,
      submission.transferAnswer,
      submission.flawAnswer,
      session.language
    );
  }

  const overallScore = Math.round(
    (evalDecision.feynmanScore +
      evalDecision.transferScore +
      evalDecision.flawDetectionScore) /
      3
  );

  const passed =
    evalDecision.feynmanScore >= 72 &&
    evalDecision.transferScore >= 72 &&
    evalDecision.flawDetectionScore >= 72 &&
    overallScore >= 75;

  let receipt: MasteryReceipt | undefined;

  if (passed) {
    const baseline = node.baselineScore ?? 30;
    const learnerConfidence =
      typeof submission.confidence === "number"
        ? Math.max(0, Math.min(100, Math.round(submission.confidence)))
        : node.lastConfidence ?? 75;
    const calibrationGap = learnerConfidence - overallScore;

    let calibrationVerdict: MasteryReceipt["calibrationVerdict"] = "Calibrated";
    if (node.diagnosedMisconception?.confidenceAtDetection && node.diagnosedMisconception.confidenceAtDetection >= 75) {
      calibrationVerdict = "Overconfident Gap Repaired";
    } else if (calibrationGap <= -20) {
      calibrationVerdict = "Underconfident Mastery";
    }

    node.status = "proven";
    node.masteryScore = Math.max(node.masteryScore, overallScore);
    if (node.diagnosedMisconception) {
      node.diagnosedMisconception.resolved = true;
    }

    receipt = {
      receiptId: makeId("proof"),
      conceptId: node.id,
      conceptTitle: node.title,
      subjectTitle: session.subjectTitle,
      language: session.language,
      level: session.level,
      baselineScore: baseline,
      verifiedScore: overallScore,
      delta: overallScore - baseline,
      learnerConfidence,
      calibrationGap,
      calibrationVerdict,
      feynmanScore: Math.round(evalDecision.feynmanScore),
      transferScore: Math.round(evalDecision.transferScore),
      flawDetectionScore: Math.round(evalDecision.flawDetectionScore),
      invariantsVerified:
        evalDecision.invariantsHit.length > 0
          ? evalDecision.invariantsHit
          : node.invariants,
      misconceptionsRepaired: node.diagnosedMisconception
        ? [node.diagnosedMisconception.label]
        : [],
      evaluatorSummary: evalDecision.feedback,
      issuedAt: new Date().toISOString(),
      modeUsed,
    };
    session.receipts.push(receipt);

    const nextNode = session.nodes.find(
      (candidate) =>
        candidate.status === "locked" &&
        candidate.prerequisites.every(
          (reqId) => session.nodes.find((n) => n.id === reqId)?.status === "proven"
        )
    );

    if (nextNode) {
      nextNode.status = "diagnosing";
      session.activeConceptId = nextNode.id;
      session.turns.push({
        id: makeId("turn"),
        role: "tutor",
        content: `Verified **${node.title}** (${overallScore}/100, +${overallScore - baseline} pts from diagnostic)! Mastery Receipt issued.\n\n${getNextNodeDiagnosticQuestion(nextNode, session.language)}`,
        timestamp: new Date().toISOString(),
        stageTag: "proven",
        conceptId: nextNode.id,
        quickReplies: [
          `Here is my intuition for ${nextNode.title}...`,
          "I'm not sure yet — show me where beginners get stuck.",
        ],
      });
    } else {
      session.turns.push({
        id: makeId("turn"),
        role: "tutor",
        content: `All concepts in **${session.subjectTitle}** are now **PROVEN**! Download or print your full Mastery Proof Receipt from the right panel.`,
        timestamp: new Date().toISOString(),
        stageTag: "proven",
        conceptId: node.id,
      });
    }
  }

  return {
    passed,
    overallScore,
    feynmanScore: Math.round(evalDecision.feynmanScore),
    transferScore: Math.round(evalDecision.transferScore),
    flawDetectionScore: Math.round(evalDecision.flawDetectionScore),
    invariantsHit: evalDecision.invariantsHit,
    missingGaps: evalDecision.missingGaps,
    feedback: evalDecision.feedback,
    receipt,
    session,
    modeUsed,
  };
}

export function selectActiveConcept(sessionId: string, conceptId: string): LearningSession {
  const session = sessions.get(sessionId);
  if (!session) throw new Error("Session not found.");
  const target = session.nodes.find((n) => n.id === conceptId);
  if (!target) throw new Error("Concept not found.");
  if (target.status === "locked") {
    throw new Error("Complete prerequisite concepts first to unlock this node.");
  }
  session.activeConceptId = target.id;
  return session;
}
