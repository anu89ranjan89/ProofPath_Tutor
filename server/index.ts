import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { resolveProvider } from "./llmProvider.js";
import { SUBJECTS } from "./subjects.js";
import {
  createSession,
  evaluateProofSubmission,
  getSession,
  handleTutorTurn,
  selectActiveConcept,
} from "./tutorService.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    const provider = resolveProvider();
    res.json({
      ok: true,
      app: "ProofPath AI Tutor",
      activeProvider: provider.mode,
      languages: ["en", "hi", "hinglish", "ta", "es"],
    });
  });

  app.get("/api/subjects", (_req, res) => {
    res.json({ subjects: SUBJECTS });
  });

  app.post("/api/session/start", async (req, res) => {
    try {
      const { subjectId, customTopic, language, level, runtimeOverride } = req.body ?? {};
      const session = await createSession({
        subjectId: subjectId || "recursion",
        customTopic,
        language,
        level,
        runtimeOverride,
      });
      res.status(201).json({ session });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to start session.",
      });
    }
  });

  app.get("/api/session/:id", (req, res) => {
    const session = getSession(req.params.id);
    if (!session) {
      res.status(404).json({ error: "Session not found." });
      return;
    }
    res.json({ session });
  });

  app.post("/api/session/:id/concept", (req, res) => {
    try {
      const { conceptId } = req.body ?? {};
      const session = selectActiveConcept(req.params.id, conceptId);
      res.json({ session });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Cannot switch concept.",
      });
    }
  });

  app.post("/api/tutor/turn", async (req, res) => {
    try {
      const { sessionId, message, confidence, reframeMode, language, level, runtimeOverride } =
        req.body ?? {};
      if (!sessionId || !message || typeof message !== "string") {
        res.status(400).json({ error: "sessionId and message are required." });
        return;
      }
      const result = await handleTutorTurn({
        sessionId,
        message,
        confidence,
        reframeMode,
        language,
        level,
        runtimeOverride,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Tutor turn failed.",
      });
    }
  });

  app.post("/api/proof/evaluate", async (req, res) => {
    try {
      const {
        sessionId,
        conceptId,
        feynmanAnswer,
        transferAnswer,
        flawAnswer,
        confidence,
        language,
        level,
        runtimeOverride,
      } = req.body ?? {};

      if (!sessionId || !conceptId) {
        res.status(400).json({ error: "sessionId and conceptId are required." });
        return;
      }

      const result = await evaluateProofSubmission({
        sessionId,
        conceptId,
        feynmanAnswer: String(feynmanAnswer ?? ""),
        transferAnswer: String(transferAnswer ?? ""),
        flawAnswer: String(flawAnswer ?? ""),
        confidence,
        language,
        level,
        runtimeOverride,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Proof evaluation failed.",
      });
    }
  });

  // Serve built frontend in production
  const distDir = path.resolve(__dirname, "../../dist");
  app.use(express.static(distDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, "index.html"), (err) => {
      if (err) {
        res.status(200).send("ProofPath API running. Run `npm run dev` for Vite UI.");
      }
    });
  });

  return app;
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, () => {
    console.log(`ProofPath AI Tutor server listening on http://localhost:${port}`);
  });
}
