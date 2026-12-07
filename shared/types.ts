export type LanguageCode = "en" | "hi" | "hinglish" | "ta" | "es";

export type LearnerLevel = "intuitive" | "practical" | "rigorous";

export type ProviderMode = "demo" | "gemini" | "openai" | "groq";

export type ReframeMode = "analogy" | "trace" | "first_principles";

export type ConceptStatus =
  | "locked"
  | "diagnosing"
  | "stuck"
  | "scaffolding"
  | "ready_for_proof"
  | "proven";

export interface MisconceptionRecord {
  id: string;
  label: string;
  explanation: string;
  resolved: boolean;
  detectedAtTurn: number;
  confidenceAtDetection?: number;
}

export interface ProofChallenge {
  feynmanPrompt: string;
  transferPrompt: string;
  flawPrompt: string;
  buggyClaim: string;
  flawHint: string;
}

export interface ConceptNode {
  id: string;
  title: string;
  summary: string;
  prerequisites: string[];
  status: ConceptStatus;
  masteryScore: number; // 0 to 100
  baselineScore: number | null;
  lastConfidence?: number;
  invariants: string[];
  diagnosedMisconception: MisconceptionRecord | null;
  proofChallenge: ProofChallenge;
}

export interface SubjectTemplate {
  id: string;
  title: string;
  category: string;
  tagline: string;
  estimatedMinutes: number;
  initialDiagnosticQuestion: string;
  quickReplies: string[];
  nodes: Omit<ConceptNode, "status" | "masteryScore" | "baselineScore" | "diagnosedMisconception">[];
}

export interface ChatTurn {
  id: string;
  role: "tutor" | "learner";
  content: string;
  timestamp: string;
  confidence?: number;
  calibrationNote?: string;
  stageTag?: "diagnostic" | "misconception_found" | "scaffolding" | "ready_for_proof" | "proven";
  conceptId?: string;
  detectedMisconception?: string;
  quickReplies?: string[];
}

export interface MasteryReceipt {
  receiptId: string;
  conceptId: string;
  conceptTitle: string;
  subjectTitle: string;
  language: LanguageCode;
  level: LearnerLevel;
  baselineScore: number;
  verifiedScore: number;
  delta: number;
  learnerConfidence: number;
  calibrationGap: number;
  calibrationVerdict: "Calibrated" | "Overconfident Gap Repaired" | "Underconfident Mastery";
  feynmanScore: number;
  transferScore: number;
  flawDetectionScore: number;
  invariantsVerified: string[];
  misconceptionsRepaired: string[];
  evaluatorSummary: string;
  issuedAt: string;
  modeUsed: ProviderMode;
}

export interface LearningSession {
  sessionId: string;
  subjectId: string;
  subjectTitle: string;
  customTopic?: string;
  language: LanguageCode;
  level: LearnerLevel;
  activeConceptId: string;
  nodes: ConceptNode[];
  turns: ChatTurn[];
  receipts: MasteryReceipt[];
  turnCount: number;
  createdAt: string;
}

export interface RuntimeOverride {
  provider?: ProviderMode;
  apiKey?: string;
}

export interface TutorTurnResponse {
  session: LearningSession;
  tutorTurn: ChatTurn;
  modeUsed: ProviderMode;
}

export interface ProofSubmission {
  sessionId: string;
  conceptId: string;
  feynmanAnswer: string;
  transferAnswer: string;
  flawAnswer: string;
  confidence?: number;
  language?: LanguageCode;
  level?: LearnerLevel;
  runtimeOverride?: RuntimeOverride;
}

export interface ProofEvaluationResult {
  passed: boolean;
  overallScore: number;
  feynmanScore: number;
  transferScore: number;
  flawDetectionScore: number;
  invariantsHit: string[];
  missingGaps: string[];
  feedback: string;
  receipt?: MasteryReceipt;
  session: LearningSession;
  modeUsed: ProviderMode;
}
