import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// ---------------------------------------------------------------------------
// CORS (l'APK Capacitor appelle l'API depuis l'origine https://localhost)
// ---------------------------------------------------------------------------
const ALLOWED_ORIGINS = new Set<string>([
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
  "http://localhost:3000",
  ...(process.env.APP_URL ? [process.env.APP_URL.replace(/\/$/, "")] : []),
  ...(process.env.CORS_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
]);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Lazy-initialized Gemini clients
let genAI: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  if (!genAI && process.env.GEMINI_API_KEY) {
    genAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAI;
}

// Dedicated v1beta client for Gemini TTS (speechMetadata / speechConfig require v1beta)
let ttsAi: GoogleGenAI | null = null;
function getTtsAI(): GoogleGenAI | null {
  if (!ttsAi && process.env.GEMINI_API_KEY) {
    ttsAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return ttsAi;
}

const KIGO_VOICES = {
  female: ["Kore", "Zephyr"],
  male: ["Charon", "Fenrir", "Puck"],
} as const;

const DEFAULT_GITHUB_REPO = "Gavosta/Kigo";
const updateCache = new Map<string, { expiresAt: number; payload: any }>();

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    appName: "Kigo",
  });
});

// Check latest APK release on GitHub so users can update in-place without uninstalling
app.get("/api/app-update", async (req, res) => {
  try {
    const repo = String(
      req.query.repo || process.env.VITE_GITHUB_REPOSITORY || DEFAULT_GITHUB_REPO
    ).trim();
    if (!repo || !repo.includes("/")) {
      return res.json({ configured: false, latestVersion: null, apkUrl: null });
    }

    const forceRefresh = req.query.refresh === "1" || req.query.refresh === "true";
    const cached = updateCache.get(repo);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      return res.json(cached.payload);
    }

    const ghRes = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Kigo-App-Updater",
      },
    });
    if (!ghRes.ok) {
      return res.status(ghRes.status).json({
        configured: true,
        error:
          ghRes.status === 404
            ? "Aucune publication trouvée sur GitHub"
            : `Erreur GitHub (${ghRes.status})`,
      });
    }
    const release: any = await ghRes.json();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const apkAsset =
      assets.find((a: any) => typeof a?.name === "string" && a.name.toLowerCase().endsWith(".apk")) || null;
    const payload = {
      configured: true,
      repository: repo,
      latestVersion: release.tag_name || release.name || null,
      releaseName: release.name || release.tag_name || null,
      releaseNotes: release.body || "",
      publishedAt: release.published_at || null,
      htmlUrl: release.html_url || null,
      apkUrl: apkAsset?.browser_download_url || null,
      apkName: apkAsset?.name || null,
      apkSizeBytes: apkAsset?.size || null,
    };

    updateCache.set(repo, { expiresAt: Date.now() + 60_000, payload });
    return res.json(payload);
  } catch (err: any) {
    console.warn("App update check error:", err?.message || err);
    return res.status(502).json({ error: "Impossible de vérifier les mises à jour" });
  }
});

// Built-in In-App Speech Synthesis via Gemini TTS (works reliably on Android WebView without phone settings)
app.post("/api/tts", async (req, res) => {
  try {
    const {
      text,
      languageCode = "es",
      gender = "female",
      voiceName,
      speed = "normal",
    } = req.body || {};

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Texte requis pour la synthèse vocale" });
    }

    const client = getTtsAI();

    if (!client) {
      return res.status(503).json({ error: "Synthèse vocale serveur indisponible (GEMINI_API_KEY manquante)" });
    }

    const safeGender: "female" | "male" = gender === "male" ? "male" : "female";
    const allowedPool = KIGO_VOICES[safeGender];
    const allVoices = [...KIGO_VOICES.female, ...KIGO_VOICES.male];
    const selectedVoice =
      typeof voiceName === "string" && allVoices.includes(voiceName as any)
        ? voiceName
        : allowedPool[0];

    const speedNote =
      speed === "turtle"
        ? "Speak slowly, clearly, and distinctly for a language learner."
        : "Speak clearly and naturally at a friendly conversational pace.";

    const stylePrompt = `Native ${String(languageCode).toUpperCase()} pronunciation. ${speedNote}`;

    const ttsResponse = await client.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: text.trim().slice(0, 600),
              speechMetadata: { style: stylePrompt },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const inlineData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) {
      return res.status(502).json({ error: "Audio non généré" });
    }

    return res.json({
      audioBase64: inlineData.data,
      mimeType: inlineData.mimeType || "audio/wav",
      voiceName: selectedVoice,
      gender: safeGender,
    });
  } catch (err: any) {
    console.warn("Gemini TTS error:", err?.message || err);
    return res.status(502).json({ error: "Erreur de synthèse vocale" });
  }
});

// Real-time AI Language Conversation Tutor endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const {
      message,
      language = "Espagnol",
      scenario = "café",
      userLevel = "débutant",
      history = [],
    } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message requis" });
    }

    const ai = getGenAI();

    if (!ai) {
      return res.status(503).json({
        error: "Le tuteur IA Gemini n'est pas encore configuré (GEMINI_API_KEY manquante dans les secrets du serveur).",
      });
    }

    // Build system instruction tailored to richer, longer interactive discussions
    const systemInstruction = `Tu es Kigo, un coach d'apprentissage de langue chaleureux, curieux et immersif.
La langue cible apprise par l'utilisateur est : ${language}.
Le scénario actuel de jeu de rôle est : ${scenario}.
Le niveau de l'utilisateur est : ${userLevel}.

Règles impératives :
1. Réponds TOUJOURS dans la langue cible (${language}) avec une vraie réponse conversationnelle développée de 3 à 5 phrases riches, vivantes et naturelles (adapte le vocabulaire au niveau ${userLevel}).
2. Développe le contexte du scénario (${scenario}) avec des détails concrets, rebondis sur ce que vient de dire l'apprenant, partage une petite anecdote ou information culturelle pertinente, puis termine par une question ouverte engageante pour prolonger longuement la discussion.
3. Analyse le message de l'utilisateur. S'il y a une faute de grammaire, de vocabulaire ou de conjugaison, formule une correction claire et bienveillante en français. Si le message est correct, mets correction à null.
4. Fournis une traduction française fidèle et complète de toute ta réponse.
5. Propose 3 suggestions de réponses riches et variées (phrases complètes) que l'utilisateur peut utiliser pour poursuivre la conversation dans la langue cible.`;

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-16)
          .map((h: { sender: string; text: string }) => `${h.sender === "user" ? "Utilisateur" : "Kigo"}: ${h.text}`)
          .join("\n")
      : "";

    const userPrompt = `${formattedHistory ? `Historique de la discussion :\n${formattedHistory}\n\n` : ""}Dernier message de l'apprenant : "${message}"`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: userPrompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: "Réponse développée (3 à 5 phrases) dans la langue cible",
            },
            translation: {
              type: Type.STRING,
              description: "Traduction française complète de la réponse",
            },
            correction: {
              type: Type.STRING,
              nullable: true,
              description: "Correction et conseil en français, ou null si aucune erreur",
            },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 suggestions de réponses complètes dans la langue cible",
            },
          },
          required: ["reply", "translation", "suggestions"],
        },
      },
    });

    const rawText = (response.text || "{}").trim();
    const parsed = JSON.parse(rawText);

    return res.json({
      reply: parsed.reply || "",
      translation: parsed.translation || "",
      correction: parsed.correction ?? null,
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
      xpAwarded: 5,
    });
  } catch (error: any) {
    console.error("Gemini API /api/chat error:", error?.message || error);
    const status = Number(error?.status) || 502;
    return res.status(status >= 400 && status < 600 ? status : 502).json({
      error: "Impossible de joindre le tuteur IA Gemini pour le moment. Vérifiez la configuration de GEMINI_API_KEY et réessayez.",
    });
  }
});

// Daily challenge suggestion endpoint
app.get("/api/daily-tip", async (req, res) => {
  const language = (req.query.language as string) || "Espagnol";
  const tips: Record<string, { phrase: string; phonetic: string; meaning: string; context: string }> = {
    Espagnol: {
      phrase: "¡Poco a poco se anda lejos!",
      phonetic: "PO-ko a PO-ko se AN-da LE-hos",
      meaning: "Petit à petit, on va loin !",
      context: "Proverbe populaire pour garder la motivation dans l'apprentissage.",
    },
    Anglais: {
      phrase: "Practice makes perfect!",
      phonetic: "PRAK-tis meyks PUR-fikt",
      meaning: "C'est en forgeant qu'on devient forgeron !",
      context: "La clé de l'aisance orale est la répétition quotidienne.",
    },
    Japonais: {
      phrase: "七転び八起き (Nana korobi ya oki)",
      phonetic: "na-na ko-ro-bi ya o-ki",
      meaning: "Tomber sept fois, se relever huit.",
      context: "La persévérance est au cœur de la maîtrise de la langue.",
    },
    Italien: {
      phrase: "Chi va piano va sano e va lontano!",
      phonetic: "ki va PYA-no va SA-no e va lon-TA-no",
      meaning: "Qui va doucement va sûrement et va loin !",
      context: "Idéal pour réviser 5 minutes par jour sans stress.",
    },
    Allemand: {
      phrase: "Übung macht den Meister!",
      phonetic: "OO-bung makht dehn MYS-ter",
      meaning: "L'entraînement fait le maître !",
      context: "Révise chaque jour pour débloquer les ligues supérieures.",
    },
  };

  const tip = tips[language] || tips["Espagnol"];
  res.json(tip);
});

// Setup Vite development middleware or static production serve
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Kigo Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
