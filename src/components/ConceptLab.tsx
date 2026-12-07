import { useMemo, useState } from "react";
import { FlaskConical, Play, RotateCcw } from "lucide-react";

interface Props {
  subjectId: string;
  subjectTitle: string;
  masteryScore: number;
  lastConfidence?: number;
}

export function ConceptLab({ subjectId, subjectTitle, masteryScore, lastConfidence }: Props) {
  // 1. Recursion Call Stack Lab
  const [stackFrames, setStackFrames] = useState<Array<{ label: string; state: "active" | "base" | "overflow" }>>([
    { label: "countdown(3) -> waiting", state: "active" },
    { label: "countdown(2) -> waiting", state: "active" },
  ]);

  // 2. Bayes Frequency Lab
  const [prevalence, setPrevalence] = useState(1); // out of 1000
  const [falsePosPct, setFalsePosPct] = useState(1); // %

  // 3. SQL Join Filter Lab
  const [sqlFilterInOn, setSqlFilterInOn] = useState(false);

  // 4. Compound Growth Lab
  const [shockPct, setShockPct] = useState(50);

  // 5. Gradient Descent Lab
  const [lr, setLr] = useState(0.25);
  const [gdPath, setGdPath] = useState<number[]>([-3.0]);

  const bayesStats = useMemo(() => {
    const sick = prevalence;
    const healthy = 1000 - sick;
    const truePos = Math.round(sick * 0.99);
    const falsePos = Math.round((healthy * falsePosPct) / 100);
    const totalPos = Math.max(1, truePos + falsePos);
    const posterior = ((truePos / totalPos) * 100).toFixed(1);
    return { sick, truePos, falsePos, totalPos, posterior };
  }, [prevalence, falsePosPct]);

  const compoundStats = useMemo(() => {
    const down = 1 - shockPct / 100;
    const up = 1 + shockPct / 100;
    const finalVal = +(100 * down * up).toFixed(1);
    const lossPct = +(100 - finalVal).toFixed(1);
    return { finalVal, lossPct };
  }, [shockPct]);

  const currentW = gdPath[gdPath.length - 1];
  const currentLoss = +(currentW * currentW).toFixed(2);
  const gdDiverging = Math.abs(currentW) > 4.2;

  const stepGradient = () => {
    if (gdPath.length >= 12) return;
    const w = gdPath[gdPath.length - 1];
    const slope = 2 * w; // d/dw (w^2)
    const nextW = +(w - lr * slope).toFixed(2);
    setGdPath((prev) => [...prev, nextW]);
  };

  if (subjectId === "recursion") {
    return (
      <div className="lab-card">
        <div className="lab-head">
          <FlaskConical size={14} />
          <span>Interactive Lab: Call-Stack Memory</span>
        </div>
        <div className="lab-actions">
          <button
            type="button"
            className="btn btn-xs"
            onClick={() =>
              setStackFrames([
                { label: "countdown(3)", state: "active" },
                { label: "countdown(2)", state: "active" },
                { label: "countdown(1)", state: "active" },
                { label: "countdown(0) -> BASE RETURN", state: "base" },
              ])
            }
          >
            Safe: n &lt;= 0
          </button>
          <button
            type="button"
            className="btn btn-xs btn-signal"
            onClick={() =>
              setStackFrames([
                { label: "countdown(-1) [skipped 0!]", state: "active" },
                { label: "countdown(-2)", state: "active" },
                { label: "countdown(-3)", state: "active" },
                { label: "countdown(-4)", state: "active" },
                { label: "STACK OVERFLOW CRASH!", state: "overflow" },
              ])
            }
          >
            Buggy: n == 0 (-1)
          </button>
          <button
            type="button"
            className="btn btn-xs"
            onClick={() => setStackFrames((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))}
          >
            Unwind 1
          </button>
        </div>
        <div className="stack-well">
          {[...stackFrames].reverse().map((frame, i) => (
            <div key={i} className={`stack-frame frame-${frame.state}`}>
              <span>#{stackFrames.length - i}</span>
              <strong>{frame.label}</strong>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subjectId === "bayes") {
    return (
      <div className="lab-card">
        <div className="lab-head">
          <FlaskConical size={14} />
          <span>Interactive Lab: 1,000-Person Base Rate</span>
        </div>
        <div className="lab-slider-row">
          <label>
            Prevalence: <strong>{prevalence} / 1,000</strong>
          </label>
          <input
            type="range"
            min={1}
            max={100}
            value={prevalence}
            onChange={(e) => setPrevalence(Number(e.target.value))}
          />
        </div>
        <div className="lab-slider-row">
          <label>
            False Positive Rate: <strong>{falsePosPct}%</strong>
          </label>
          <input
            type="range"
            min={1}
            max={10}
            value={falsePosPct}
            onChange={(e) => setFalsePosPct(Number(e.target.value))}
          />
        </div>
        <div className="bayes-readout">
          <div>
            <span className="dot dot-green" /> True Positives: <strong>{bayesStats.truePos}</strong>
          </div>
          <div>
            <span className="dot dot-red" /> False Alarms: <strong>{bayesStats.falsePos}</strong>
          </div>
          <div className="bayes-posterior">
            Actual P(Sick | Positive) = <strong>{bayesStats.posterior}%</strong>
          </div>
        </div>
      </div>
    );
  }

  if (subjectId === "sql-joins") {
    const sampleRows = [
      { user: "Asha", orderStatus: "paid", keepWhere: true, keepOn: true },
      { user: "Ravi", orderStatus: "NULL (no order)", keepWhere: false, keepOn: true },
      { user: "Meera", orderStatus: "pending", keepWhere: false, keepOn: true },
    ];
    return (
      <div className="lab-card">
        <div className="lab-head">
          <FlaskConical size={14} />
          <span>Interactive Lab: SQL Filter Placement</span>
        </div>
        <div className="lab-actions">
          <button
            type="button"
            className={`btn btn-xs ${!sqlFilterInOn ? "btn-signal" : ""}`}
            onClick={() => setSqlFilterInOn(false)}
          >
            WHERE o.status = &apos;paid&apos;
          </button>
          <button
            type="button"
            className={`btn btn-xs ${sqlFilterInOn ? "btn-cobalt" : ""}`}
            onClick={() => setSqlFilterInOn(true)}
          >
            ON ... AND o.status = &apos;paid&apos;
          </button>
        </div>
        <div className="sql-table">
          {sampleRows.map((r) => {
            const kept = sqlFilterInOn ? r.keepOn : r.keepWhere;
            return (
              <div key={r.user} className={`sql-row ${kept ? "kept" : "dropped"}`}>
                <span>{r.user}</span>
                <code>{r.orderStatus}</code>
                <strong>{kept ? "KEPT" : "DROPPED"}</strong>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (subjectId === "compound-growth") {
    return (
      <div className="lab-card">
        <div className="lab-head">
          <FlaskConical size={14} />
          <span>Interactive Lab: Asymmetric Shock</span>
        </div>
        <div className="lab-slider-row">
          <label>
            Drop then Rebound: <strong>-{shockPct}% then +{shockPct}%</strong>
          </label>
          <input
            type="range"
            min={10}
            max={80}
            step={5}
            value={shockPct}
            onChange={(e) => setShockPct(Number(e.target.value))}
          />
        </div>
        <div className="compound-bars">
          <div className="bar-item">
            <span>Start Capital</span>
            <div className="bar-track">
              <div className="bar-fill bar-cobalt" style={{ width: "100%" }} />
            </div>
            <strong>₹100</strong>
          </div>
          <div className="bar-item">
            <span>After -{shockPct}% / +{shockPct}%</span>
            <div className="bar-track">
              <div className="bar-fill bar-signal" style={{ width: `${compoundStats.finalVal}%` }} />
            </div>
            <strong>₹{compoundStats.finalVal} (-{compoundStats.lossPct}%)</strong>
          </div>
        </div>
      </div>
    );
  }

  if (subjectId === "gradient-descent") {
    const mapX = (w: number) => 120 + Math.max(-4.5, Math.min(4.5, w)) * 24;
    const mapY = (w: number) => 86 - Math.min(18, w * w) * 4.2;

    return (
      <div className="lab-card">
        <div className="lab-head">
          <FlaskConical size={14} />
          <span>Interactive Lab: Loss Valley &amp; η</span>
        </div>
        <div className="lab-slider-row">
          <label>
            Learning Rate η: <strong>{lr.toFixed(2)}</strong>{" "}
            {lr > 0.95 ? "(Overshoot Zone!)" : lr < 0.15 ? "(Slow Crawl)" : "(Sweet Spot)"}
          </label>
          <input
            type="range"
            min={0.08}
            max={1.15}
            step={0.05}
            value={lr}
            onChange={(e) => setLr(Number(e.target.value))}
          />
        </div>
        <svg viewBox="0 0 240 96" className="gd-svg" aria-label="Loss parabola simulation">
          <path
            d="M 12 10 Q 120 162 228 10"
            fill="none"
            stroke="#161513"
            strokeWidth="2.2"
          />
          {gdPath.map((w, idx) => (
            <circle
              key={idx}
              cx={mapX(w)}
              cy={mapY(w)}
              r={idx === gdPath.length - 1 ? 5.5 : 3}
              fill={idx === gdPath.length - 1 ? (gdDiverging ? "#E54B2B" : "#1746A2") : "#EFA00B"}
              stroke="#161513"
              strokeWidth="1.5"
            />
          ))}
        </svg>
        <div className="lab-actions" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 11.5, fontFamily: "var(--font-mono)" }}>
            w={currentW} · Loss={currentLoss} {gdDiverging ? "· DIVERGING!" : ""}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="btn btn-xs btn-cobalt" onClick={stepGradient}>
              <Play size={11} /> Step
            </button>
            <button type="button" className="btn btn-xs" onClick={() => setGdPath([-3.0])}>
              <RotateCcw size={11} /> Reset
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="lab-card">
      <div className="lab-head">
        <FlaskConical size={14} />
        <span>Calibration Radar: {subjectTitle}</span>
      </div>
      <div className="compound-bars">
        <div className="bar-item">
          <span>Verified Mastery</span>
          <div className="bar-track">
            <div className="bar-fill bar-cobalt" style={{ width: `${masteryScore}%` }} />
          </div>
          <strong>{masteryScore}%</strong>
        </div>
        <div className="bar-item">
          <span>Stated Confidence</span>
          <div className="bar-track">
            <div className="bar-fill bar-signal" style={{ width: `${lastConfidence ?? 50}%` }} />
          </div>
          <strong>{lastConfidence ?? 50}%</strong>
        </div>
      </div>
    </div>
  );
}
