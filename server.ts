import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const portArgIdx = process.argv.indexOf("--port");
const portFromArg =
  portArgIdx !== -1 && process.argv[portArgIdx + 1]
    ? Number(process.argv[portArgIdx + 1])
    : NaN;
const portFromEnv = Number(process.env.PORT);
const PORT =
  Number.isInteger(portFromArg) && portFromArg > 0 && portFromArg <= 65535
    ? portFromArg
    : Number.isInteger(portFromEnv) && portFromEnv > 0 && portFromEnv <= 65535
      ? portFromEnv
      : 3000;

app.use(express.json({ limit: "15mb" }));

// ---------------------------------------------------------------------------
// CORS (l'APK Capacitor appelle l'API depuis l'origine https://localhost)
// ---------------------------------------------------------------------------
const ALLOWED_ORIGINS = new Set<string>([
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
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

const GITHUB_REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const LANG_CODE_RE = /^[a-z]{2}(-[A-Za-z]{2})?$/;

// Check latest APK release on GitHub so users can update in-place without uninstalling
app.get("/api/app-update", async (req, res) => {
  try {
    const rawRepo = String(
      req.query.repo || process.env.VITE_GITHUB_REPOSITORY || DEFAULT_GITHUB_REPO
    ).trim();
    if (!rawRepo || !GITHUB_REPO_RE.test(rawRepo)) {
      return res.status(400).json({ configured: false, latestVersion: null, apkUrl: null, error: "Format de dépôt GitHub invalide" });
    }
    const repo = rawRepo;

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
      signal: AbortSignal.timeout(8000),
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
    const exeAssets = assets.filter(
      (a: any) => typeof a?.name === "string" && a.name.toLowerCase().endsWith(".exe")
    );
    const winPortableAsset =
      exeAssets.find((a: any) => a.name.toLowerCase().includes("portable")) || null;
    const winExeAsset =
      exeAssets.find(
        (a: any) =>
          a.name.toLowerCase().includes("windows") && !a.name.toLowerCase().includes("portable")
      ) ||
      exeAssets.find((a: any) => !a.name.toLowerCase().includes("portable")) ||
      exeAssets[0] ||
      null;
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
      winExeUrl: winExeAsset?.browser_download_url || null,
      winExeName: winExeAsset?.name || null,
      winExeSizeBytes: winExeAsset?.size || null,
      winPortableUrl: winPortableAsset?.browser_download_url || null,
      winPortableName: winPortableAsset?.name || null,
    };

    updateCache.set(repo, { expiresAt: Date.now() + 60_000, payload });
    return res.json(payload);
  } catch (err: any) {
    console.warn("App update check error:", err?.message || err);
    return res.status(502).json({ error: "Impossible de vérifier les mises à jour" });
  }
});

const TTS_LOCALE_MAP: Record<string, string> = {
  es: "es-ES",
  en: "en-US",
  fr: "fr-FR",
  ja: "ja-JP",
  it: "it-IT",
  de: "de-DE",
  pt: "pt-BR",
  zh: "zh-CN",
  ar: "ar-SA",
  ru: "ru-RU",
  ko: "ko-KR",
  nl: "nl-NL",
};

const TTS_VOICE_PERSONAS: Record<string, string> = {
  Kore: "Warm, friendly, relaxed woman with gentle natural smiling intonation.",
  Zephyr: "Soft, airy, soothing woman speaking smoothly and effortlessly.",
  Charon: "Calm, grounded, reassuring man with a warm natural resonance.",
  Fenrir: "Clear, approachable, lively man with authentic everyday cadence.",
  Puck: "Bright, expressive, upbeat man with natural conversational energy.",
};

function sanitizeSpeechText(raw: string): string {
  return raw
    .replace(/[`*_~#>]+/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);
}

// Built-in In-App Speech Synthesis via Gemini 3.8 Flash TTS (natural prosody & breathing)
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

    const cleanText = sanitizeSpeechText(text);
    if (!cleanText) {
      return res.status(400).json({ error: "Texte invalide pour la synthèse vocale" });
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

    const normalizedInputLang =
      typeof languageCode === "string" && LANG_CODE_RE.test(languageCode.trim())
        ? languageCode.trim().toLowerCase()
        : "es";
    const baseLang = normalizedInputLang.split("-")[0];
    const bcp47 = normalizedInputLang.includes("-")
      ? `${baseLang}-${normalizedInputLang.split("-")[1].toUpperCase()}`
      : TTS_LOCALE_MAP[baseLang] || "es-ES";

    const personaStyle = TTS_VOICE_PERSONAS[selectedVoice] || TTS_VOICE_PERSONAS.Kore;
    const pacingStyle =
      speed === "turtle"
        ? "Speak at a relaxed, unhurried learning pace—clear and gentle while keeping natural melody and connected flow, never robotic or choppy."
        : "Speak at an effortless everyday conversational pace with natural rhythm, subtle rises and falls in pitch, and light breathing pauses at punctuation—never stiff, monotone, or announcer-like.";

    const stylePrompt = `Authentic native ${bcp47} speaker. ${personaStyle} ${pacingStyle}`;

    const interaction = await client.interactions.create({
      model: "gemini-3.8-flash-tts",
      input: [
        {
          type: "text",
          text: cleanText,
          annotations: [
            {
              type: "speech_metadata",
              style: stylePrompt,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: bcp47,
            voice: selectedVoice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return res.status(502).json({ error: "Audio non généré" });
    }

    return res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || "audio/wav",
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

    const safeMessage = typeof message === "string" ? message.trim() : "";
    if (!safeMessage) {
      return res.status(400).json({ error: "Message requis" });
    }
    if (safeMessage.length > 1500) {
      return res.status(400).json({ error: "Message trop long (1500 caractères maximum)" });
    }

    const safeLanguage = String(language || "Espagnol").trim().slice(0, 40);
    const safeScenario = String(scenario || "café").trim().slice(0, 80);
    const allowedLevels = new Set(["débutant", "intermédiaire", "avancé"]);
    const safeUserLevel = allowedLevels.has(String(userLevel)) ? String(userLevel) : "débutant";

    const ai = getGenAI();

    if (!ai) {
      return res.status(503).json({
        error: "Le tuteur IA Gemini n'est pas encore configuré (GEMINI_API_KEY manquante dans les secrets du serveur).",
      });
    }

    // Build system instruction tailored to richer, longer interactive discussions
    const systemInstruction = `Tu es Kigo, un coach d'apprentissage de langue chaleureux, curieux et immersif.
La langue cible apprise par l'utilisateur est : ${safeLanguage}.
Le scénario actuel de jeu de rôle est : ${safeScenario}.
Le niveau de l'utilisateur est : ${safeUserLevel}.

Règles impératives :
1. Réponds TOUJOURS dans la langue cible (${safeLanguage}) avec une vraie réponse conversationnelle développée de 3 à 5 phrases riches, vivantes et naturelles (adapte le vocabulaire au niveau ${safeUserLevel}).
2. Développe le contexte du scénario (${safeScenario}) avec des détails concrets, rebondis sur ce que vient de dire l'apprenant, partage une petite anecdote ou information culturelle pertinente, puis termine par une question ouverte engageante pour prolonger longuement la discussion.
3. Analyse le message de l'utilisateur. S'il y a une faute de grammaire, de vocabulaire ou de conjugaison, formule une correction claire et bienveillante en français. Si le message est correct, mets correction à null.
4. Fournis une traduction française fidèle et complète de toute ta réponse.
5. Propose 3 suggestions de réponses riches et variées (phrases complètes) que l'utilisateur peut utiliser pour poursuivre la conversation dans la langue cible.`;

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-16)
          .filter(
            (h): h is { sender: string; text: string } =>
              Boolean(h) &&
              typeof h === "object" &&
              (h.sender === "user" || h.sender === "kigo") &&
              typeof h.text === "string" &&
              h.text.trim().length > 0
          )
          .map((h) => `${h.sender === "user" ? "Utilisateur" : "Kigo"}: ${h.text.trim().slice(0, 1500)}`)
          .join("\n")
      : "";

    const userPrompt = `${formattedHistory ? `Historique de la discussion :\n${formattedHistory}\n\n` : ""}Dernier message de l'apprenant : "${safeMessage}"`;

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
      context: "Révise chaque jour pour maintenir ta série et progresser rapidement.",
    },
    Français: {
      phrase: "Petit à petit, l'oiseau fait son nid.",
      phonetic: "puh-tee ah puh-tee, lwah-zo feh sohn nee",
      meaning: "La régularité mène toujours au succès.",
      context: "Quelques minutes d'écoute active chaque jour font la différence.",
    },
    Portugais: {
      phrase: "Água mole em pedra dura tanto bate até que fura.",
      phonetic: "AH-gwah MOH-lee ehn PEH-drah DOO-rah",
      meaning: "À force de persévérance, tout obstacle finit par céder.",
      context: "Expression brésilienne et portugaise idéale pour garder le rythme.",
    },
    "Chinois (Mandarin)": {
      phrase: "千里之行，始于足下 (Qiānlǐ zhī xíng, shǐ yú zúxià)",
      phonetic: "tchyen-lee jir shing, shir yoo dzoo-shyah",
      meaning: "Un voyage de mille lieues commence par un premier pas.",
      context: "Proverbe célèbre rappelant l'importance de commencer aujourd'hui.",
    },
    Arabe: {
      phrase: "من جدّ وجد (Man jadda wajada)",
      phonetic: "man jad-da wa-ja-da",
      meaning: "Qui cherche avec persévérance finit par trouver.",
      context: "Adage classique qui valorise l'effort régulier.",
    },
    Russe: {
      phrase: "Повторение — мать учения.",
      phonetic: "pav-ta-RYE-ni-ye mat oo-CHE-ni-ya",
      meaning: "La répétition est la mère de l'apprentissage.",
      context: "Revois tes cartes de vocabulaire pour ancrer chaque mot durablement.",
    },
    Coréen: {
      phrase: "시작이 반이다 (Sijagi banida)",
      phonetic: "shi-ja-gi ba-ni-da",
      meaning: "Commencer, c'est déjà faire la moitié du chemin.",
      context: "Lancer une leçon courte suffit souvent à débloquer toute ta session.",
    },
    Néerlandais: {
      phrase: "De aanhouder wint!",
      phonetic: "duh AHN-how-dur vint",
      meaning: "C'est celui qui persévère qui gagne !",
      context: "Garde ta série active en pratiquant un peu chaque jour.",
    },
  };

  const tip = tips[language] || tips["Espagnol"];
  res.json(tip);
});

// Setup Vite development middleware or static production serve
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      plugins: [
        {
          name: "kigo-disable-hmr-client",
          enforce: "post",
          transform(code, id) {
            if (id.includes("vite/dist/client/client.mjs")) {
              return code
                .replace(
                  "transport.connect(createHMRHandler(handleMessage));",
                  "/* HMR disabled in Express middlewareMode */"
                )
                .replace(
                  'throw new Error("send was called before connect");',
                  "return;"
                )
                .replace(
                  'throw new Error("invoke was called before connect");',
                  "return undefined;"
                );
            }
            return null;
          },
        },
      ],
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
