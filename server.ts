
import fs from "node:fs";
import { createServer as createHttpServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  GoogleGenAI,
  Type,
  type Content,
  type GenerateContentConfig,
} from "@google/genai";
import { config as loadEnv } from "dotenv";
import express from "express";
import { createServer as createViteServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv({
  path: [path.resolve(__dirname, ".env.local"), path.resolve(__dirname, ".env")],
});
const PORT = Number.parseInt(process.env.PORT ?? "3001", 10);
const HOST =
  process.env.HOST ??
  (process.env.PORT ? "0.0.0.0" : "localhost");
const MODEL_ID = "gemini-4-hydrogen";

const PORTFOLIO_SYSTEM_INSTRUCTION = `You are the architectural systems assistant inside Al Marzan's 3D spatial developer portfolio (almarzan.com, Dhaka, Bangladesh).
Answer concisely in crisp plain text (2 to 4 short sentences or up to 3 compact bullet points, no markdown headings or code fences unless asked).
Al Marzan's 6-layer stack:
- L5 Interface: React 19, TypeScript, Three.js WebGL2, Tailwind CSS, Motion.
- L4 Intelligence: Local LLMs (Ollama/llama.cpp), Gemini APIs, RAG Pipelines, Tool-Calling Agents, Embeddings, Eval Guardrails.
- L3 Application: Next.js SSR, Node.js, Python FastAPI, REST & GraphQL, Auth & Edge.
- L2 Data & API: PostgreSQL, Redis, SQLite, WebSockets, Schema Migrations.
- L1 Systems: Linux (Debian/Arch), Docker, Nginx TLS 1.3, Git workflows, CI/CD.
- L0 Kernel: TCP/IP packets, POSIX syscalls, Memory pages, Bash/Zsh, Hardening.
System Integrations: Gemini & Ollama, Three.js & WebGL2, PostgreSQL & Redis, REST/GraphQL/WS, GitHub Actions & Git, Docker & Nginx.
Selected Work: Responsive Tester (multi-viewport 3D rig), ALMARZAN.COM (this 3D portfolio), YouTube Video Downloader (Python adaptive stream tool), Programming & Git Notes.
Stay grounded in these real facts; if asked about something unrelated or unknown, state that clearly.`;

interface HistoryTurn {
  role?: unknown;
  text?: unknown;
}

interface AskRequestBody {
  prompt?: unknown;
  activeRoom?: unknown;
  activeFloor?: unknown;
  activeIntegration?: unknown;
  history?: unknown;
}

interface IntegrationBriefBody {
  integrationName?: unknown;
  category?: unknown;
  protocol?: unknown;
  summary?: unknown;
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractApiErrorDetails(
  err: unknown,
): { status: number; message: string } {
  const rawMessage =
    err instanceof Error
      ? err.message
      : "Unexpected error communicating with Gemini API.";

  const rawStatus =
    typeof (err as { status?: unknown })?.status === "number"
      ? (err as { status: number }).status
      : 502;

  let cleanMessage = rawMessage.trim();
  let resolvedStatus = rawStatus;

  if (cleanMessage.startsWith("{")) {
    try {
      const parsed = JSON.parse(cleanMessage) as {
        error?: {
          code?: unknown;
          message?: unknown;
          status?: unknown;
        };
        message?: unknown;
      };

      if (typeof parsed?.error?.code === "number") {
        resolvedStatus = parsed.error.code;
      }

      if (
        typeof parsed?.error?.message === "string" &&
        parsed.error.message.trim()
      ) {
        cleanMessage = parsed.error.message.trim();
      } else if (
        typeof parsed?.message === "string" &&
        parsed.message.trim()
      ) {
        cleanMessage = parsed.message.trim();
      }
    } catch {
      // Keep original error message.
    }
  }

  return {
    status:
      resolvedStatus >= 400 && resolvedStatus < 600
        ? resolvedStatus
        : 502,
    message:
      cleanMessage || "Unexpected error communicating with Gemini API.",
  };
}

function isTransientError(status: number, message: string): boolean {
  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /UNAVAILABLE|high demand|overloaded|rate limit|try again/i.test(message)
  );
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: string | Content[],
  config: GenerateContentConfig,
) {
  const retryDelaysMs = [300, 650];
  let lastError: unknown;

  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
    try {
      return await ai.models.generateContent({
        model: MODEL_ID,
        contents,
        config,
      });
    } catch (err: unknown) {
      lastError = err;

      const { status, message } = extractApiErrorDetails(err);

      const shouldRetry =
        attempt < retryDelaysMs.length &&
        isTransientError(status, message);

      if (!shouldRetry) {
        throw err;
      }

      await sleep(retryDelaysMs[attempt]);
    }
  }

  throw lastError;
}

// Start the server on the exact localhost port.
async function listenOnPort(
  server: ReturnType<typeof createHttpServer>,
  port: number,
  host: string,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const onError = (err: NodeJS.ErrnoException) => {
      server.off("listening", onListening);
      reject(err);
    };

    const onListening = () => {
      server.off("error", onError);
      resolve();
    };

    server.once("error", onError);
    server.once("listening", onListening);

    server.listen(port, host);
  });
}

async function startServer() {
  const app = express();
  const httpServer = createHttpServer(app);

  app.use(express.json({ limit: "64kb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      model: MODEL_ID,
    });
  });

  // AI chat endpoint
  app.post("/api/ai/ask", async (req, res) => {
    const body = (req.body ?? {}) as AskRequestBody;

    const rawPrompt =
      typeof body.prompt === "string" ? body.prompt.trim() : "";

    if (rawPrompt.length < 2 || rawPrompt.length > 600) {
      res.status(400).json({
        error: "Please enter a question between 2 and 600 characters.",
      });
      return;
    }

    const ai = getGenAIClient();

    if (!ai) {
      res.status(503).json({
        error:
          "Gemini API key is not configured. Set GEMINI_API_KEY in .env.local or the environment, then restart the server.",
      });
      return;
    }

    const contextNotes: string[] = [];

    if (typeof body.activeRoom === "string" && body.activeRoom.trim()) {
      contextNotes.push(`Current room: ${body.activeRoom.trim()}`);
    }

    if (typeof body.activeFloor === "string" && body.activeFloor.trim()) {
      contextNotes.push(`Focused stack layer: ${body.activeFloor.trim()}`);
    }

    if (
      typeof body.activeIntegration === "string" &&
      body.activeIntegration.trim()
    ) {
      contextNotes.push(
        `Focused integration node: ${body.activeIntegration.trim()}`,
      );
    }

    const fullPrompt =
      contextNotes.length > 0
        ? `[Spatial Context: ${contextNotes.join(" | ")}]\n\nQuestion: ${rawPrompt}`
        : rawPrompt;

    const conversationContents: Content[] = [];

    if (Array.isArray(body.history)) {
      const recentTurns = (body.history as HistoryTurn[]).slice(-6);

      for (const turn of recentTurns) {
        const role =
          turn?.role === "model"
            ? "model"
            : turn?.role === "user"
              ? "user"
              : null;

        const text =
          typeof turn?.text === "string" ? turn.text.trim() : "";

        if (role && text.length > 0 && text.length <= 1200) {
          conversationContents.push({
            role,
            parts: [{ text }],
          });
        }
      }
    }

    conversationContents.push({
      role: "user",
      parts: [{ text: fullPrompt }],
    });

    try {
      const response = await generateWithRetry(
        ai,
        conversationContents,
        {
          systemInstruction: PORTFOLIO_SYSTEM_INSTRUCTION,
        },
      );

      const answer = response.text?.trim();

      if (!answer) {
        res.status(502).json({
          error:
            "The model returned an empty response. Please try rephrasing your question.",
        });
        return;
      }

      res.json({
        answer,
        model: MODEL_ID,
      });
    } catch (err: unknown) {
      const { status, message } = extractApiErrorDetails(err);

      res.status(status).json({
        error: message,
      });
    }
  });

  // AI integration brief endpoint
  app.post("/api/ai/integration-brief", async (req, res) => {
    const body = (req.body ?? {}) as IntegrationBriefBody;

    const integrationName =
      typeof body.integrationName === "string"
        ? body.integrationName.trim()
        : "";

    if (integrationName.length < 2 || integrationName.length > 80) {
      res.status(400).json({
        error: "Please select a valid integration node to analyze.",
      });
      return;
    }

    const ai = getGenAIClient();

    if (!ai) {
      res.status(503).json({
        error:
          "Gemini API key is not configured. Set GEMINI_API_KEY in .env.local or the environment, then restart the server.",
      });
      return;
    }

    const category =
      typeof body.category === "string" ? body.category.trim() : "";

    const protocol =
      typeof body.protocol === "string" ? body.protocol.trim() : "";

    const summary =
      typeof body.summary === "string" ? body.summary.trim() : "";

    const prompt = [
      `Analyze the integration node "${integrationName}" in Al Marzan's 6-layer spatial stack.`,
      category ? `Category: ${category}` : "",
      protocol ? `Protocols: ${protocol}` : "",
      summary ? `Summary: ${summary}` : "",
      "Return a crisp technical brief grounded in the 6-layer architecture.",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const response = await generateWithRetry(ai, prompt, {
        systemInstruction: PORTFOLIO_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            connectedLayers: {
              type: Type.STRING,
              description:
                "Which stack floors (e.g. L5 -> L3 -> L2) this integration bridges.",
            },
            pipelineSummary: {
              type: Type.STRING,
              description:
                "1-2 concise sentences describing runtime data flow.",
            },
            reliabilityNote: {
              type: Type.STRING,
              description:
                "1 concise sentence on latency, security, or resilience guardrails.",
            },
            recommendedPairings: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description: "2 to 3 short paired technology tags.",
            },
          },
          required: [
            "connectedLayers",
            "pipelineSummary",
            "reliabilityNote",
            "recommendedPairings",
          ],
        },
      });

      const rawJson = response.text?.trim();

      if (!rawJson) {
        res.status(502).json({
          error:
            "The model returned an empty architecture brief. Please try again.",
        });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        connectedLayers?: string;
        pipelineSummary?: string;
        reliabilityNote?: string;
        recommendedPairings?: string[];
      };

      res.json({
        integrationName,
        model: MODEL_ID,
        brief: {
          connectedLayers: parsed.connectedLayers ?? "",
          pipelineSummary: parsed.pipelineSummary ?? "",
          reliabilityNote: parsed.reliabilityNote ?? "",
          recommendedPairings: Array.isArray(
            parsed.recommendedPairings,
          )
            ? parsed.recommendedPairings.slice(0, 4)
            : [],
        },
      });
    } catch (err: unknown) {
      const { status, message } = extractApiErrorDetails(err);

      res.status(status).json({
        error: message,
      });
    }
  });

  // Development: run Vite inside the Express server.
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws:
          process.env.DISABLE_HMR === "true"
            ? false
            : { server: httpServer },
      },
      appType: "spa",
    });

    app.use(vite.middlewares);
  } else {
    // Production: serve the built frontend.
    const distDir = path.resolve(__dirname, "dist");

    app.use(
      "/assets",
      express.static(path.join(distDir, "assets"), {
        immutable: true,
        maxAge: "1y",
      }),
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: 0,
      }),
    );

    app.get("/{*splat}", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");

      if (fs.existsSync(indexHtml)) {
        res.setHeader("Cache-Control", "no-cache");
        res.sendFile(indexHtml);
      } else {
        res.status(404).send(
          "Build output not found. Run npm run build first.",
        );
      }
    });
  }

  await listenOnPort(httpServer, PORT, HOST);

  console.log(
    `Spatial portfolio server listening on http://${HOST}:${PORT}`,
  );
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
