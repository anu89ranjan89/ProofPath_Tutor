import { useState } from "react";
import { Award, CheckCircle2, Sparkles, X, AlertTriangle } from "lucide-react";
import { ConceptNode, ProofEvaluationResult } from "../../shared/types";

interface Props {
  node: ConceptNode;
  onClose: () => void;
  onSubmit: (answers: {
    feynmanAnswer: string;
    transferAnswer: string;
    flawAnswer: string;
    confidence: number;
  }) => Promise<ProofEvaluationResult>;
}

export function ProofGateModal({ node, onClose, onSubmit }: Props) {
  const [feynmanAnswer, setFeynmanAnswer] = useState("");
  const [transferAnswer, setTransferAnswer] = useState("");
  const [flawAnswer, setFlawAnswer] = useState("");
  const [confidence, setConfidence] = useState(75);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ProofEvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await onSubmit({ feynmanAnswer, transferAnswer, flawAnswer, confidence });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillStrongExample = () => {
    setFeynmanAnswer(
      `At its core, ${node.title} works because ${node.invariants[0]} Therefore, every step stays bounded and predictable instead of silently failing.`
    );
    setTransferAnswer(
      `In this new scenario, I apply the exact rule: ${node.invariants[1] ?? node.invariants[0]} Because the conditions change the base state, checking this rule first prevents wrong outputs.`
    );
    setFlawAnswer(
      `This claim is wrong because it ignores the boundary case (${node.proofChallenge.flawHint}). When that assumption fails, the logic breaks even though it looked fine on normal inputs.`
    );
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <div>
            <div className="badge badge-live" style={{ marginBottom: 8 }}>
              <Award size={12} /> 3-Step Mastery Proof Gate
            </div>
            <h2 style={{ margin: 0, fontSize: 20 }}>{node.title}</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
              No passive checkboxes. Prove you actually learned by teaching, transferring, and catching a flaw.
            </p>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label>1. Teach-Back (Feynman Check)</label>
            <div className="hint">{node.proofChallenge.feynmanPrompt}</div>
            <textarea
              rows={3}
              required
              placeholder="Explain the mechanism in your own words (include cause & effect)..."
              value={feynmanAnswer}
              onChange={(e) => setFeynmanAnswer(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label>2. Novel Transfer Challenge</label>
            <div className="hint">{node.proofChallenge.transferPrompt}</div>
            <textarea
              rows={3}
              required
              placeholder="Apply the concept to this unseen scenario..."
              value={transferAnswer}
              onChange={(e) => setTransferAnswer(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label>3. Spot the Flaw</label>
            <div className="hint">{node.proofChallenge.flawPrompt}</div>
            <div className="claim-quote">{node.proofChallenge.buggyClaim}</div>
            <textarea
              rows={3}
              required
              placeholder="Explain exactly what is wrong and what breaks..."
              value={flawAnswer}
              onChange={(e) => setFlawAnswer(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label>Your Confidence Before Grading: {confidence}%</label>
            <input
              type="range"
              min={20}
              max={100}
              step={5}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
            />
            <div className="hint">
              ProofPath compares your stated confidence against your verified rubric score on your Mastery Receipt.
            </div>
          </div>

          {error && (
            <div className="eval-feedback fail" style={{ marginBottom: 12 }}>
              {error}
            </div>
          )}

          {result && (
            <div className={`eval-feedback ${result.passed ? "pass" : "fail"}`}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <strong style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {result.passed ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                  {result.passed
                    ? `Mastery Verified (${result.overallScore}/100)`
                    : `Score ${result.overallScore}/100 — Not Proven Yet`}
                </strong>
                <span style={{ fontSize: 11, opacity: 0.85 }}>
                  Teach: {result.feynmanScore} · Transfer: {result.transferScore} · Flaw: {result.flawDetectionScore}
                </span>
              </div>
              <p style={{ margin: "0 0 8px" }}>{result.feedback}</p>
              {result.missingGaps.length > 0 && (
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {result.missingGaps.map((g, idx) => (
                    <li key={idx}>{g}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={fillStrongExample}
              title="Populate a sample reasoned proof for quick demo testing"
            >
              <Sparkles size={13} /> Sample Mastery Fill
            </button>

            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn" onClick={onClose}>
                {result?.passed ? "Continue Learning" : "Back to Tutor"}
              </button>
              {!result?.passed && (
                <button type="submit" className="btn btn-proof" disabled={submitting}>
                  {submitting ? "Evaluating Proof..." : "Verify Mastery Proof"}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
