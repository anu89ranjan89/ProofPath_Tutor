import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Download,
  Globe,
  Layers,
  Lock,
  Mic,
  MicOff,
  Printer,
  RotateCcw,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  ConceptNode,
  LanguageCode,
  LearnerLevel,
  LearningSession,
  MasteryReceipt,
  ProofEvaluationResult,
  ProviderMode,
  ReframeMode,
  RuntimeOverride,
  SubjectTemplate,
} from "../shared/types";
import { ConceptLab } from "./components/ConceptLab";
import { FormattedText } from "./components/FormattedText";
import { ProofGateModal } from "./components/ProofGateModal";
import { SettingsModal } from "./components/SettingsModal";

const LANGUAGES: Array<{ code: LanguageCode; label: string; speechLang: string }> = [
  { code: "en", label: "English", speechLang: "en-US" },
  { code: "hi", label: "हिन्दी (Hindi)", speechLang: "hi-IN" },
  { code: "hinglish", label: "Hinglish", speechLang: "en-IN" },
  { code: "ta", label: "தமிழ் (Tamil)", speechLang: "ta-IN" },
  { code: "es", label: "Español", speechLang: "es-ES" },
];

const LEVELS: Array<{ code: LearnerLevel; label: string }> = [
  { code: "intuitive", label: "Intuitive (Everyday Analogy)" },
  { code: "practical", label: "Practical (Step-by-Step)" },
  { code: "rigorous", label: "Rigorous (First-Principles)" },
];

const STATUS_LABELS: Record<ConceptNode["status"], string> = {
  locked: "Locked",
  diagnosing: "Diagnosing",
  stuck: "Stuck · Gap Found",
  scaffolding: "Scaffolding",
  ready_for_proof: "Ready for Proof",
  proven: "Proven ✓",
};

const STAGE_LABELS: Record<string, string> = {
  diagnostic: "Diagnostic Probe",
  misconception_found: "Misconception Pinpointed",
  scaffolding: "Socratic Scaffold",
  ready_for_proof: "Ready for Proof Gate",
  proven: "Mastery Verified",
};

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export default function App() {
  const [subjects, setSubjects] = useState<SubjectTemplate[]>([]);
  const [serverProvider, setServerProvider] = useState<ProviderMode>("demo");
  const [override, setOverride] = useState<RuntimeOverride>({});
  const [activeModeUsed, setActiveModeUsed] = useState<ProviderMode>("demo");

  const [language, setLanguage] = useState<LanguageCode>("en");
  const [level, setLevel] = useState<LearnerLevel>("intuitive");
  const [customTopic, setCustomTopic] = useState("");

  const [session, setSession] = useState<LearningSession | null>(null);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [proofModalOpen, setProofModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [voiceReadAloud, setVoiceReadAloud] = useState(false);
  const [listening, setListening] = useState(false);
  const [confidence, setConfidence] = useState(75);
  const [teaserPick, setTeaserPick] = useState<"none" | "wrong" | "right">("none");

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/health").then((r) => r.json()),
      fetch("/api/subjects").then((r) => r.json()),
    ])
      .then(([health, subj]) => {
        if (health?.activeProvider) {
          setServerProvider(health.activeProvider);
          setActiveModeUsed(health.activeProvider);
        }
        if (Array.isArray(subj?.subjects)) {
          setSubjects(subj.subjects);
        }
      })
      .catch(() => {
        setErrorMsg("Unable to reach ProofPath API server.");
      });
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session?.turns.length]);

  const activeNode = useMemo(() => {
    if (!session) return null;
    return (
      session.nodes.find((n) => n.id === session.activeConceptId) ??
      session.nodes[0]
    );
  }, [session]);

  const overallMastery = useMemo(() => {
    if (!session || session.nodes.length === 0) return 0;
    const sum = session.nodes.reduce((acc, n) => acc + n.masteryScore, 0);
    return Math.round(sum / session.nodes.length);
  }, [session]);

  const provenCount = useMemo(() => {
    if (!session) return 0;
    return session.nodes.filter((n) => n.status === "proven").length;
  }, [session]);

  const repairedCount = useMemo(() => {
    if (!session) return 0;
    return session.nodes.filter((n) => n.diagnosedMisconception?.resolved).length;
  }, [session]);

  const speakText = (text: string) => {
    if (!voiceReadAloud || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      text.replace(/\*\*/g, "").replace(/`/g, "")
    );
    const langInfo = LANGUAGES.find((l) => l.code === language);
    utterance.lang = langInfo?.speechLang ?? "en-US";
    window.speechSynthesis.speak(utterance);
  };

  const startSession = async (subjectId: string, topicText?: string) => {
    setErrorMsg(null);
    setSending(true);
    try {
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          customTopic: topicText,
          language,
          level,
          runtimeOverride: override,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start session");
      setSession(data.session);
      const firstTurn = data.session?.turns?.[0]?.content;
      if (firstTurn) speakText(firstTurn);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not start session");
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async (textToSend?: string, reframeMode?: ReframeMode) => {
    const content = (textToSend ?? inputText).trim();
    if (!session || !content || sending) return;

    if (content === "Open Mastery Proof Gate now") {
      setProofModalOpen(true);
      return;
    }

    setSending(true);
    setErrorMsg(null);
    if (!textToSend) setInputText("");

    try {
      const res = await fetch("/api/tutor/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.sessionId,
          message: content,
          confidence,
          reframeMode,
          language,
          level,
          runtimeOverride: override,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tutor request failed");
      setSession(data.session);
      setActiveModeUsed(data.modeUsed);
      if (data.tutorTurn?.content) speakText(data.tutorTurn.content);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to get response");
    } finally {
      setSending(false);
    }
  };

  const handleSelectConcept = async (node: ConceptNode) => {
    if (!session || node.status === "locked") return;
    try {
      const res = await fetch(`/api/session/${session.sessionId}/concept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conceptId: node.id }),
      });
      const data = await res.json();
      if (res.ok && data.session) {
        setSession(data.session);
      }
    } catch {
      // ignore transient error
    }
  };

  const handleProofSubmit = async (answers: {
    feynmanAnswer: string;
    transferAnswer: string;
    flawAnswer: string;
    confidence: number;
  }): Promise<ProofEvaluationResult> => {
    if (!session || !activeNode) throw new Error("No active concept");
    const res = await fetch("/api/proof/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: session.sessionId,
        conceptId: activeNode.id,
        ...answers,
        language,
        level,
        runtimeOverride: override,
      }),
    });
    const data = (await res.json()) as ProofEvaluationResult & { error?: string };
    if (!res.ok) throw new Error(data.error || "Proof evaluation failed");
    setSession(data.session);
    setActiveModeUsed(data.modeUsed);
    return data;
  };

  const toggleVoiceInput = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg("Speech recognition is not supported in this browser; please type your answer.");
      return;
    }

    const rec = new SpeechRec();
    const langInfo = LANGUAGES.find((l) => l.code === language);
    rec.lang = langInfo?.speechLang ?? "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const downloadReceiptReport = (receipt?: MasteryReceipt) => {
    if (!session) return;
    const targets = receipt ? [receipt] : session.receipts;
    const md = [
      `# ProofPath Mastery Proof Receipt`,
      `- **Subject:** ${session.subjectTitle}`,
      `- **Language:** ${session.language} | **Level:** ${session.level}`,
      `- **Generated:** ${new Date().toISOString()}`,
      ``,
      ...targets.flatMap((r) => [
        `## ${r.conceptTitle} (${r.receiptId})`,
        `- **Baseline Diagnostic:** ${r.baselineScore}/100 → **Verified Mastery:** ${r.verifiedScore}/100 (**+${r.delta} pts**)`,
        `- **Confidence Calibration:** Stated ${r.learnerConfidence}% · Verdict: **${r.calibrationVerdict}**`,
        `- **Breakdown:** Teach-Back ${r.feynmanScore}/100 · Transfer ${r.transferScore}/100 · Spot-the-Flaw ${r.flawDetectionScore}/100`,
        `- **Misconceptions Repaired:** ${r.misconceptionsRepaired.join("; ") || "None triggered"}`,
        `- **Invariants Verified:**`,
        ...r.invariantsVerified.map((inv) => `  - ${inv}`),
        `- **Examiner Summary:** ${r.evaluatorSummary}`,
        ``,
      ]),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `proofpath-receipt-${session.subjectId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const effectiveMode = override.provider ?? activeModeUsed ?? serverProvider;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div
          className="brand"
          onClick={() => setSession(null)}
          title="Return to Subject Selector"
        >
          <div className="brand-mark">P</div>
          <div>
            <div className="brand-title">ProofPath</div>
            <div className="brand-sub">Diagnostic AI Tutor · C3 Mastery Proof</div>
          </div>
        </div>

        <div className="topbar-controls">
          <div className="control-group" title="Tutor Language">
            <Globe size={13} />
            <select
              className="control-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              aria-label="Tutor language"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group" title="Explanation Level">
            <Layers size={13} />
            <select
              className="control-select"
              value={level}
              onChange={(e) => setLevel(e.target.value as LearnerLevel)}
              aria-label="Explanation level"
            >
              {LEVELS.map((lv) => (
                <option key={lv.code} value={lv.code}>
                  {lv.label}
                </option>
              ))}
            </select>
          </div>

          <span
            className={`badge ${effectiveMode === "demo" ? "badge-demo" : "badge-live"}`}
          >
            {effectiveMode === "demo"
              ? "Offline Smart Demo"
              : `Live ${effectiveMode.toUpperCase()}`}
          </span>

          <button className="btn btn-sm" onClick={() => setSettingsOpen(true)}>
            <Settings size={14} /> Engine / Key
          </button>

          {session && (
            <button className="btn btn-sm" onClick={() => setSession(null)}>
              <RotateCcw size={14} /> New Topic
            </button>
          )}
        </div>
      </header>

      {!session ? (
        <main className="landing">
          <div className="landing-inner">
            <div className="hero-split">
              <div className="hero">
                <div className="hero-pill">
                  <Sparkles size={13} /> HomingoHackathon · Track C3 · A Tutor for Every Learner
                </div>
                <h1>
                  Stop reading explanations.
                  <br />
                  Start <em>proving</em> it clicked.
                </h1>
                <p>
                  Most study apps reward passive &ldquo;Next&rdquo; clicks. ProofPath opens with a
                  diagnostic trap to pinpoint your exact misconception, adapts in English, हिन्दी,
                  Hinglish, தமிழ், or Español, and locks the next unit until you pass a 3-part
                  Mastery Proof.
                </p>

                <div className="ledger-strip">
                  <span><strong>01</strong> Spot Stuck Point</span>
                  <span className="ledger-arrow">→</span>
                  <span><strong>02</strong> Interactive Lab + Socratic Repair</span>
                  <span className="ledger-arrow">→</span>
                  <span><strong>03</strong> 3-Part Proof &amp; Receipt</span>
                </div>

                <div className="teaser-box">
                  <div className="teaser-q">
                    <strong>5-Second Diagnostic Trap:</strong> A test is 99% accurate for a 1-in-1,000
                    condition. You test positive. Real odds you have it?
                  </div>
                  <div className="teaser-actions">
                    <button
                      type="button"
                      className={`btn btn-xs ${teaserPick === "wrong" ? "btn-signal" : ""}`}
                      onClick={() => setTeaserPick("wrong")}
                    >
                      99% sure
                    </button>
                    <button
                      type="button"
                      className={`btn btn-xs ${teaserPick === "right" ? "btn-cobalt" : ""}`}
                      onClick={() => setTeaserPick("right")}
                    >
                      About 9%
                    </button>
                  </div>
                  {teaserPick === "wrong" && (
                    <div className="teaser-result trap">
                      ✗ Classic Base-Rate Trap! Out of 1,000 people, 10 healthy people also flag
                      false-positive. Pick <strong>Bayes&apos; Theorem</strong> below to explore why.
                    </div>
                  )}
                  {teaserPick === "right" && (
                    <div className="teaser-result ok">
                      ✓ Sharp! 1 true positive vs ~10 false alarms = ~9%. Try the{" "}
                      <strong>1,000-Person Lab</strong> inside Bayes&apos; Theorem below.
                    </div>
                  )}
                </div>
              </div>

              <aside className="hero-specimen" aria-label="Sample verified mastery receipt">
                <div className="specimen-stamp">PROVEN ✓</div>
                <div className="specimen-kicker">SAMPLE MASTERY RECEIPT · #PROOF-8F2A</div>
                <h3>Base Case &amp; Termination</h3>
                <div className="specimen-diff">
                  <div><span>✗ Before:</span> Thought recursion reuses one loop frame (90% sure)</div>
                  <div><span>✓ After:</span> Verified stack frames + negative step termination</div>
                </div>
                <div className="specimen-delta">
                  <span>Baseline 25/100</span>
                  <strong>→ 88/100 (+63 pts)</strong>
                </div>
                <div className="receipt-scores" style={{ marginBottom: 0 }}>
                  <div className="receipt-stat">
                    <strong>88</strong>Teach
                  </div>
                  <div className="receipt-stat">
                    <strong>86</strong>Transfer
                  </div>
                  <div className="receipt-stat">
                    <strong>90</strong>Flaw
                  </div>
                </div>
              </aside>
            </div>

            {errorMsg && (
              <div className="eval-feedback fail" style={{ marginBottom: 18 }}>
                {errorMsg}
              </div>
            )}

            <div className="section-head">
              <h2>Pick a Diagnostic Track</h2>
              <span>5 Interactive Labs · Any Custom Topic</span>
            </div>

            <div className="subjects-grid">
              {subjects.map((subj, idx) => (
                <button
                  key={subj.id}
                  className={`subject-card tone-${idx % 5}`}
                  onClick={() => startSession(subj.id)}
                  disabled={sending}
                >
                  <div>
                    <div className="subject-top-row">
                      <span className="subject-cat">{subj.category}</span>
                      <span className="subject-num">0{idx + 1}</span>
                    </div>
                    <h3>{subj.title}</h3>
                    <p>{subj.tagline}</p>
                  </div>
                  <div className="subject-meta">
                    <span>{subj.nodes.length} Mastery Gates · ~{subj.estimatedMinutes}m</span>
                    <ArrowRight size={15} color="var(--ink)" />
                  </div>
                </button>
              ))}
            </div>

            <form
              className="custom-topic-box"
              onSubmit={(e) => {
                e.preventDefault();
                if (customTopic.trim()) startSession("custom", customTopic.trim());
              }}
            >
              <BrainCircuit size={20} color="var(--accent)" />
              <input
                type="text"
                placeholder="Or enter ANY topic (e.g., Quantum Entanglement, Options Greeks, Photosynthesis, CRISPR)..."
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!customTopic.trim() || sending}
              >
                Diagnose &amp; Start Path <ArrowRight size={15} />
              </button>
            </form>
          </div>
        </main>
      ) : (
        <main className="studio">
          {/* Left Rail: Concept Mastery Graph */}
          <aside className="panel">
            <div className="panel-header">
              <h2>
                <BrainCircuit size={14} /> Concept Mastery Graph
              </h2>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--emerald)" }}>
                {provenCount}/{session.nodes.length} Proven
              </span>
            </div>

            <div className="panel-scroll">
              <div className="progress-summary">
                <div className="progress-row">
                  <span style={{ color: "var(--text-muted)" }}>Verified Mastery</span>
                  <strong>{overallMastery}%</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${overallMastery}%` }} />
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11,
                    color: "var(--text-dim)",
                    marginTop: 8,
                  }}
                >
                  <span>Misconceptions Repaired: {repairedCount}</span>
                  <span>Turns: {session.turnCount}</span>
                </div>
              </div>

              <div className="node-list connected-path">
                {session.nodes.map((node, idx) => {
                  const isActive = node.id === activeNode?.id;
                  return (
                    <button
                      key={node.id}
                      className={`node-card ${isActive ? "active" : ""} ${
                        node.status === "locked" ? "locked" : ""
                      }`}
                      onClick={() => handleSelectConcept(node)}
                      disabled={node.status === "locked"}
                    >
                      <span className={`path-dot dot-${node.status}`}>
                        {node.status === "proven" ? "✓" : `0${idx + 1}`}
                      </span>
                      <div className="node-top">
                        <span className={`status-chip status-${node.status}`}>
                          {node.status === "locked" && <Lock size={10} />}
                          {node.status === "proven" && <CheckCircle2 size={10} />}
                          {node.status === "stuck" && <AlertCircle size={10} />}
                          {STATUS_LABELS[node.status]}
                        </span>
                        <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
                          {node.masteryScore}/100
                        </span>
                      </div>
                      <div className="node-title">{node.title}</div>
                      <div className="node-summary">{node.summary}</div>
                      {node.diagnosedMisconception && (
                        <div
                          style={{
                            fontSize: 11,
                            color: node.diagnosedMisconception.resolved
                              ? "var(--emerald)"
                              : "var(--coral)",
                          }}
                        >
                          {node.diagnosedMisconception.resolved ? "✓ Repaired: " : "⚠ Stuck: "}
                          {node.diagnosedMisconception.label}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Center: Socratic & Diagnostic Tutor */}
          <section className="chat-panel">
            <div className="panel-header">
              <h2>
                <BookOpen size={14} /> {session.subjectTitle} — {activeNode?.title}
              </h2>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn btn-sm"
                  onClick={() => setVoiceReadAloud((v) => !v)}
                  title="Toggle automatic voice read-aloud"
                >
                  {voiceReadAloud ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  {voiceReadAloud ? "Audio On" : "Audio Off"}
                </button>
                {activeNode && activeNode.status !== "proven" && (
                  <button
                    className="btn btn-sm btn-proof"
                    onClick={() => setProofModalOpen(true)}
                  >
                    <Award size={14} /> Open Proof Gate
                  </button>
                )}
              </div>
            </div>

            <div className="chat-scroll">
              {session.turns.map((turn, idx) => {
                const isLastTutor =
                  turn.role === "tutor" && idx === session.turns.length - 1;
                return (
                  <div key={turn.id} className={`msg ${turn.role}`}>
                    <div className="msg-meta">
                      <span>{turn.role === "tutor" ? "ProofPath Tutor" : "You"}</span>
                      {turn.stageTag && (
                        <span className={`status-chip status-${turn.stageTag === "misconception_found" ? "stuck" : turn.stageTag === "diagnostic" ? "diagnosing" : turn.stageTag}`}>
                          {STAGE_LABELS[turn.stageTag] ?? turn.stageTag}
                        </span>
                      )}
                    </div>
                    <div className="msg-bubble">
                      <FormattedText text={turn.content} />
                    </div>
                    {turn.calibrationNote && (
                      <div className="calibration-pill">{turn.calibrationNote}</div>
                    )}
                    {isLastTutor && turn.quickReplies && turn.quickReplies.length > 0 && (
                      <div className="quick-replies">
                        {turn.quickReplies.map((qr, qIdx) => (
                          <button
                            key={qIdx}
                            className="quick-chip"
                            onClick={() => sendMessage(qr)}
                            disabled={sending}
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {activeNode?.status === "ready_for_proof" && (
              <div className="proof-banner">
                <div style={{ fontSize: 13 }}>
                  <strong>Concept Intuition Ready!</strong> Complete the 3-step Mastery Proof to unlock the next node.
                </div>
                <button
                  className="btn btn-sm btn-proof"
                  onClick={() => setProofModalOpen(true)}
                >
                  <Award size={14} /> Launch Mastery Proof Gate
                </button>
              </div>
            )}

            {errorMsg && (
              <div style={{ padding: "0 18px 8px", color: "var(--coral)", fontSize: 12.5 }}>
                {errorMsg}
              </div>
            )}

            <div className="reframe-bar">
              <span className="reframe-label">Shift explanation:</span>
              <button
                type="button"
                className="reframe-chip"
                disabled={sending}
                onClick={() => sendMessage("Explain this with an everyday analogy", "analogy")}
              >
                Analogy
              </button>
              <button
                type="button"
                className="reframe-chip"
                disabled={sending}
                onClick={() => sendMessage("Walk me through a concrete step trace", "trace")}
              >
                Step Trace
              </button>
              <button
                type="button"
                className="reframe-chip"
                disabled={sending}
                onClick={() => sendMessage("Explain from first principles", "first_principles")}
              >
                First-Principles
              </button>
              <label className="confidence-inline" title="Confidence calibration detector">
                <span>Confidence: <strong>{confidence}%</strong></span>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={confidence}
                  onChange={(e) => setConfidence(Number(e.target.value))}
                />
              </label>
            </div>

            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={toggleVoiceInput}
                title="Speak your reasoning (browser speech-to-text)"
              >
                {listening ? <MicOff size={16} color="var(--coral)" /> : <Mic size={16} />}
              </button>
              <textarea
                rows={1}
                placeholder={`Explain your thinking in ${
                  LANGUAGES.find((l) => l.code === language)?.label ?? "your language"
                }...`}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!inputText.trim() || sending}
              >
                <Send size={15} /> {sending ? "..." : "Send"}
              </button>
            </form>
          </section>

          {/* Right Rail: Invariants & Mastery Receipts */}
          <aside className="panel">
            <div className="panel-header">
              <h2>
                <Award size={14} /> Proof &amp; Receipts
              </h2>
              {session.receipts.length > 0 && (
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    className="btn btn-sm"
                    onClick={() => window.print()}
                    title="Print Mastery Certificate"
                  >
                    <Printer size={13} />
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={() => downloadReceiptReport()}
                    title="Download full Markdown Proof Receipt"
                  >
                    <Download size={13} /> Export
                  </button>
                </div>
              )}
            </div>

            <div className="panel-scroll">
              {activeNode && (
                <>
                  <ConceptLab
                    subjectId={session.subjectId}
                    subjectTitle={session.subjectTitle}
                    masteryScore={activeNode.masteryScore}
                    lastConfidence={activeNode.lastConfidence}
                  />

                  {activeNode.diagnosedMisconception && (
                    <div
                      className={`misconception-box ${
                        activeNode.diagnosedMisconception.resolved ? "resolved" : ""
                      }`}
                    >
                      <strong style={{ display: "block", marginBottom: 6 }}>
                        {activeNode.diagnosedMisconception.resolved
                          ? "✓ Mental-Model Shift Verified"
                          : "⚠ Diagnosed Stuck Point"}
                      </strong>
                      <div className="diff-line diff-old">
                        <span>✗ Assumed:</span> {activeNode.diagnosedMisconception.label} —{" "}
                        {activeNode.diagnosedMisconception.explanation}
                      </div>
                      <div className="diff-line diff-new">
                        <span>{activeNode.diagnosedMisconception.resolved ? "✓ Repaired:" : "→ Target Rule:"}</span>{" "}
                        {activeNode.invariants[0]}
                      </div>
                    </div>
                  )}

                  <div className="info-card">
                    <h3>
                      <ShieldCheck size={14} color="var(--accent)" /> Core Invariants to Prove
                    </h3>
                    <ul className="invariant-list">
                      {activeNode.invariants.map((inv, i) => (
                        <li key={i}>{inv}</li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              <h3
                style={{
                  fontSize: 12,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--text-muted)",
                  margin: "16px 0 10px",
                }}
              >
                Verified Mastery Receipts ({session.receipts.length})
              </h3>

              {session.receipts.length === 0 ? (
                <div className="info-card" style={{ color: "var(--text-muted)", fontSize: 12.5 }}>
                  No concepts proven yet. Pass the 3-step Mastery Proof Gate (Teach-Back, Novel Transfer, Spot-the-Flaw) to earn your first verified receipt.
                </div>
              ) : (
                session.receipts.map((r) => (
                  <div key={r.receiptId} className="receipt-card">
                    <div className="receipt-stamp">PROVEN</div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingRight: 62 }}>
                      <strong style={{ fontSize: 13 }}>{r.conceptTitle}</strong>
                      <span className="badge badge-live">+{r.delta} pts</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 4 }}>
                      Baseline {r.baselineScore}/100 → Proven {r.verifiedScore}/100 · {r.calibrationVerdict}
                    </div>
                    <div className="receipt-scores">
                      <div className="receipt-stat">
                        <strong>{r.feynmanScore}</strong>
                        Teach
                      </div>
                      <div className="receipt-stat">
                        <strong>{r.transferScore}</strong>
                        Transfer
                      </div>
                      <div className="receipt-stat">
                        <strong>{r.flawDetectionScore}</strong>
                        Flaw
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
                      {r.evaluatorSummary}
                    </div>
                    <button
                      className="btn btn-sm"
                      style={{ width: "100%" }}
                      onClick={() => downloadReceiptReport(r)}
                    >
                      <Download size={13} /> Download Receipt (.md)
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        </main>
      )}

      {proofModalOpen && activeNode && (
        <ProofGateModal
          node={activeNode}
          onClose={() => setProofModalOpen(false)}
          onSubmit={handleProofSubmit}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          serverDefaultMode={serverProvider}
          override={override}
          onSave={setOverride}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
