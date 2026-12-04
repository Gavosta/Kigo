import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import {
  upsertUserSession,
  getUserSession,
  getUserAnalytics,
  getDatabaseStats,
} from "./server/db";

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

// ---------------------------------------------------------------------------
// Authentification Google & Appareil + session Kigo signée
// ---------------------------------------------------------------------------
const GOOGLE_CLIENT_IDS = (process.env.GOOGLE_CLIENT_ID || "")
  .split(",")
  .map((v) => v.trim())
  .filter(Boolean);
const googleClient = new OAuth2Client();

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours

function resolveSessionSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const secretFile = path.join(process.cwd(), "data", ".kigo_session_secret");
  try {
    if (fs.existsSync(secretFile)) {
      const saved = fs.readFileSync(secretFile, "utf-8").trim();
      if (saved.length >= 32) return saved;
    }
    const generated = crypto.randomBytes(32).toString("hex");
    fs.mkdirSync(path.dirname(secretFile), { recursive: true });
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString("hex");
  }
}

const SESSION_SECRET = resolveSessionSecret();

type SessionPayload = { email: string; sub: string; exp: number };

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function signSession(payload: SessionPayload): string {
  const body = b64url(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifySession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf-8")) as SessionPayload;
    if (!payload.email || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : undefined;
  const session = verifySession(token);
  if (!session) {
    return res.status(401).json({ error: "Connexion requise ou session expirée" });
  }
  (req as any).kigoUser = session;
  next();
}

// Échange un ID token Google contre une session Kigo
app.post("/api/auth/google", async (req, res) => {
  try {
    const { idToken } = req.body || {};
    if (!idToken || typeof idToken !== "string") {
      return res.status(400).json({ error: "idToken requis" });
    }
    if (GOOGLE_CLIENT_IDS.length === 0) {
      return res.status(503).json({ error: "GOOGLE_CLIENT_ID n'est pas configuré sur le serveur" });
    }

    const ticket = await googleClient.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_IDS });
    const g = ticket.getPayload();
    if (!g || !g.email || !g.sub) {
      return res.status(401).json({ error: "Jeton Google invalide" });
    }
    if (g.email_verified === false) {
      return res.status(401).json({ error: "Adresse courriel Google non vérifiée" });
    }

    const email = g.email.trim().toLowerCase();
    const token = signSession({ email, sub: g.sub, exp: Date.now() + SESSION_TTL_MS });

    return res.json({
      success: true,
      token,
      user: { email, name: g.name || email.split("@")[0], picture: g.picture || null, sub: g.sub },
    });
  } catch (err: any) {
    console.warn("Google sign-in verification failed:", err?.message || err);
    return res.status(401).json({ error: "Vérification du jeton Google échouée" });
  }
});

// Session d'appareil signée pour garantir la persistance SQLite même sans Google OAuth
app.post("/api/auth/device", (req, res) => {
  try {
    const { email, deviceId } = req.body || {};
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return res.status(400).json({ error: "Adresse courriel valide requise" });
    }
    const cleanEmail = email.trim().toLowerCase().slice(0, 120);
    const cleanDevice =
      typeof deviceId === "string" && deviceId.trim().length >= 8
        ? deviceId.trim().slice(0, 80)
        : crypto.randomUUID();
    const token = signSession({
      email: cleanEmail,
      sub: `device:${cleanDevice}`,
      exp: Date.now() + SESSION_TTL_MS,
    });
    return res.json({ success: true, token, email: cleanEmail });
  } catch (err: any) {
    console.warn("Device session issue error:", err?.message || err);
    return res.status(500).json({ error: "Erreur d'initialisation de session" });
  }
});

// Database sync endpoints (SQLite WAL relationnel & transactionnel)
app.post("/api/progress/sync", requireAuth, (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !payload.stats) {
      return res.status(400).json({ error: "Données de progression requises" });
    }

    const email: string = (req as any).kigoUser.email;
    payload.stats.email = email;

    const { updatedAt } = upsertUserSession(email, payload);

    return res.json({
      success: true,
      timestamp: updatedAt,
      email,
      message: "Progression enregistrée dans la base SQLite Kigo.",
    });
  } catch (err: any) {
    console.error("Error syncing progress to DB:", err);
    return res.status(500).json({ error: "Erreur lors de la synchronisation BDD", details: err?.message });
  }
});

app.get("/api/progress/me", requireAuth, (req, res) => {
  try {
    const email: string = (req as any).kigoUser.email;
    const data = getUserSession(email);
    return res.json({ success: true, data });
  } catch (err: any) {
    console.error("Error fetching progress from DB:", err);
    return res.status(500).json({ error: "Erreur lors de la récupération BDD", details: err?.message });
  }
});

app.get("/api/progress/overview", requireAuth, (req, res) => {
  try {
    const email: string = (req as any).kigoUser.email;
    const overview = getUserAnalytics(email);
    return res.json({ success: true, overview });
  } catch (err: any) {
    console.error("Error computing progress overview:", err);
    return res.status(500).json({ error: "Erreur analytique BDD" });
  }
});

app.get("/api/progress-status", (_req, res) => {
  const stats = getDatabaseStats();
  return res.json({
    status: "online",
    storageType: stats.engine,
    totalAccounts: stats.totalAccounts,
    lastSync: stats.lastSync,
  });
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
const ttsAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

const KIGO_VOICES = {
  female: ["Kore", "Zephyr"],
  male: ["Charon", "Fenrir", "Puck"],
} as const;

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
    const repo = String(req.query.repo || process.env.VITE_GITHUB_REPOSITORY || "").trim();
    if (!repo || !repo.includes("/")) {
      return res.json({ configured: false, latestVersion: null, apkUrl: null });
    }
    const ghRes = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Kigo-App-Updater",
      },
    });
    if (!ghRes.ok) {
      return res.status(ghRes.status).json({ configured: true, error: "Aucune publication trouvée" });
    }
    const release: any = await ghRes.json();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const apkAsset =
      assets.find((a: any) => typeof a?.name === "string" && a.name.toLowerCase().endsWith(".apk")) || null;
    return res.json({
      configured: true,
      latestVersion: release.tag_name || release.name || null,
      releaseName: release.name || release.tag_name || null,
      releaseNotes: release.body || "",
      publishedAt: release.published_at || null,
      htmlUrl: release.html_url || null,
      apkUrl: apkAsset?.browser_download_url || null,
      apkName: apkAsset?.name || null,
      apkSizeBytes: apkAsset?.size || null,
    });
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

    const client =
      ttsAi ||
      (process.env.GEMINI_API_KEY
        ? new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY,
            apiVersion: "v1beta",
            httpOptions: { headers: { "User-Agent": "aistudio-build" } },
          })
        : null);

    if (!client) {
      return res.status(503).json({ error: "Synthèse vocale serveur indisponible" });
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

    // Fallback if no Gemini API key is configured yet
    if (!ai) {
      const defaultReplies: Record<string, { reply: string; translation: string; correction?: string; suggestions: string[] }> = {
        Espagnol: {
          reply: "¡Hola! Qué alegría verte por aquí hoy en la cafetería. Tenemos café recién molido, té verde y tostadas con tomate y aceite de oliva. ¿Qué te gustaría pedir para empezar y cómo va tu semana?",
          translation: "Bonjour ! Quelle joie de te voir ici aujourd'hui au café. Nous avons du café fraîchement moulu, du thé vert et des tartines à la tomate et à l'huile d'olive. Que souhaiterais-tu commander pour commencer et comment se passe ta semaine ?",
          suggestions: ["Un café con leche y una tostada, por favor.", "Mi semana va muy bien, ¿y la tuya?", "¿Qué postre me recomiendas hoy?"],
        },
        Anglais: {
          reply: "Hello there! Welcome in, it is so nice to chat with you today. We just baked fresh cinnamon rolls and brewed a new roast from Colombia. Would you like coffee or tea to start, and what brings you to this neighborhood?",
          translation: "Bonjour ! Bienvenue, c'est un plaisir de discuter avec toi aujourd'hui. Nous venons de sortir des roulés à la cannelle du four et de préparer un nouveau café de Colombie. Souhaites-tu un café ou un thé pour commencer, et qu'est-ce qui t'amène dans ce quartier ?",
          suggestions: ["I'd love an iced coffee and a cinnamon roll, please.", "I am exploring the city and practicing my English.", "What else is popular on your menu today?"],
        },
        Japonais: {
          reply: "こんにちは！いらっしゃいませ。今日はとてもいい天気ですね。おすすめの抹茶ラテと温かいお茶がありますよ。どちらにしましょうか？週末のご予定もぜひ教えてください。",
          translation: "Bonjour ! Bienvenue. Il fait très beau aujourd'hui. Nous avons un latte matcha recommandé et du thé chaud. Lequel préférez-vous ? Parlez-moi aussi de vos projets pour le week-end.",
          suggestions: ["抹茶ラテをお願いします (Un latte matcha s'il vous plaît)", "今週末は友達と出かけます (Ce week-end je sors avec des amis)", "他にどんなメニューがありますか？ (Quels autres choix avez-vous ?)"],
        },
        Italien: {
          reply: "Ciao! Che piacere incontrarti oggi qui al bar. Abbiamo appena sfornato dei cornetti caldi alla crema e il caffè è davvero ottimo. Cosa posso prepararti per iniziare, e cosa hai in programma per il resto della giornata?",
          translation: "Salut ! Quel plaisir de te retrouver aujourd'hui au café. Nous venons juste de sortir des croissants chauds à la crème et le café est vraiment excellent. Que puis-je te préparer pour commencer, et qu'as-tu prévu pour le reste de la journée ?",
          suggestions: ["Un cappuccino e un cornetto alla crema, per favore.", "Oggi voglio visitare il museo del centro.", "Qual è la specialità della casa?"],
        },
        Allemand: {
          reply: "Hallo! Schön, dich heute hier zu sehen. Wir haben frischen Kaffee, Kräutertee und leckeren Apfelstrudel aus dem Ofen. Was darf ich dir bringen und wie verbringst du normalerweise deinen Nachmittag?",
          translation: "Bonjour ! Ravi de te voir ici aujourd'hui. Nous avons du café frais, de la tisane et un délicieux strudel aux pommes tout juste sorti du four. Que puis-je t'apporter et comment passes-tu habituellement ton après-midi ?",
          suggestions: ["Einen Kaffee und ein Stück Apfelstrudel, bitte.", "Ich lerne heute Deutsch und gehe später spazieren.", "Was kostet das zusammen?"],
        },
      };

      const fallback = defaultReplies[language] || defaultReplies["Espagnol"];
      return res.json({
        reply: fallback.reply,
        translation: fallback.translation,
        correction: null,
        suggestions: fallback.suggestions,
        xpAwarded: 20,
        streakBonus: true,
      });
    }

    // Build system instruction tailored to richer, longer interactive discussions
    const systemInstruction = `Tu es Kigo, un coach d'apprentissage de langue chaleureux, curieux et immersif.
La langue cible apprise par l'utilisateur est : ${language}.
Le scénario actuel de jeu de rôle est : ${scenario}.
Le niveau de l'utilisateur est : ${userLevel}.

Règles impératives :
1. Réponds TOUJOURS dans la langue cible (${language}) avec une vraie réponse conversationnelle développée de **3 à 5 phrases riches, vivantes et naturelles** (adapte le vocabulaire au niveau ${userLevel}).
2. Développe le contexte du scénario (${scenario}) avec des détails concrets, rebondis sur ce que vient de dire l'apprenant, partage une petite anecdote ou information culturelle pertinente, puis termine par **une question ouverte engageante** pour prolonger longuement la discussion.
3. Analyse le message de l'utilisateur. S'il y a une faute de grammaire, de vocabulaire ou de conjugaison, formule une correction claire et bienveillante en français. Si le message est correct, mets la correction à null.
4. Fournis une traduction française fidèle et complète de toute ta réponse.
5. Propose 3 suggestions de réponses riches et variées (phrases complètes) que l'utilisateur peut utiliser pour poursuivre la conversation dans la langue cible.
6. Réponds STRICTEMENT sous format JSON valide respectant ce schéma :
{
  "reply": "Ta réponse développée (3 à 5 phrases) dans la langue cible",
  "translation": "La traduction française complète de ta réponse",
  "correction": "Correction et conseil en français (ou null si aucune erreur)",
  "suggestions": ["Suggestion complète 1", "Suggestion complète 2", "Suggestion complète 3"]
}`;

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
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text || "{}";
    let parsed: any = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = {
        reply: rawText,
        translation: "Discussion en direct avec Kigo",
        correction: null,
        suggestions: ["Continuer la discussion"],
      };
    }

    return res.json({
      reply: parsed.reply || "¡Genial!",
      translation: parsed.translation || "Génial !",
      correction: parsed.correction || null,
      suggestions: parsed.suggestions && Array.isArray(parsed.suggestions) ? parsed.suggestions : ["Bien sûr !"],
      xpAwarded: 25,
    });
  } catch (error: any) {
    console.warn("Gemini API call notice:", error?.message || error);

    const language = req.body?.language || "Espagnol";
    const smartFallbacks: Record<string, { reply: string; translation: string; suggestions: string[] }> = {
      Espagnol: {
        reply: "¡Muy bien dicho! Me encanta conversar contigo sobre este tema porque usas expresiones muy naturales. Cuéntame un poco más sobre tu día o qué te gustaría explorar ahora en nuestra conversación.",
        translation: "Très bien dit ! J'adore discuter avec toi de ce sujet car tu utilises des expressions très naturelles. Raconte-moi un peu plus ta journée ou ce que tu aimerais explorer maintenant dans notre conversation.",
        suggestions: ["Hoy practico mucho y quiero hablar más fluido.", "¿Qué costumbres son populares en España?", "Cuéntame sobre la comida típica."],
      },
      Anglais: {
        reply: "That sounds wonderful! You are expressing your ideas very clearly today, and I really enjoy keeping this conversation going. Tell me a bit more about what inspires you or what you would like to discuss next!",
        translation: "C'est formidable ! Tu exprimes tes idées très clairement aujourd'hui, et j'aime beaucoup poursuivre cette conversation. Dis-m'en un peu plus sur ce qui t'inspire ou ce dont tu aimerais parler ensuite !",
        suggestions: ["I want to talk about travel and culture.", "Can you ask me a tougher question?", "How do native speakers say this casually?"],
      },
      Japonais: {
        reply: "とても上手ですね！会話がどんどん自然になっていますよ。日本の文化や食べ物の中で、特に興味があることは何ですか？ぜひ詳しく教えてください。",
        translation: "C'est très bien ! Ta conversation devient de plus en plus naturelle. Parmi la culture ou la cuisine japonaise, qu'est-ce qui t'intéresse particulièrement ? Dis-m'en plus.",
        suggestions: ["日本の料理が大好きです (J'adore la cuisine japonaise)", "もっと長い文を練習したいです (Je veux pratiquer des phrases plus longues)"],
      },
      Italien: {
        reply: "Molto bene! Il tuo italiano è sempre più scorrevole e piacevole da ascoltare. Raccontami cosa ti piacerebbe vedere in Italia durante un viaggio e quali piatti vorresti assolutamente assaggiare!",
        translation: "Très bien ! Ton italien est de plus en plus fluide et agréable à écouter. Raconte-moi ce que tu aimerais voir en Italie pendant un voyage et quels plats tu voudrais absolument goûter !",
        suggestions: ["Vorrei visitare Roma e Firenze.", "Adoro cucinare la pasta fresca.", "Possiamo continuare su questo tema?"],
      },
      Allemand: {
        reply: "Sehr gut gemacht! Dein Deutsch wird mit jedem Satz flüssiger und sicherer. Erzähl mir doch etwas mehr darüber, warum du diese Sprache lernst und welche Reiseziele dich besonders interessieren.",
        translation: "Très bien fait ! Ton allemand devient plus fluide et assuré à chaque phrase. Raconte-moi pourquoi tu apprends cette langue et quelles destinations t'intéressent particulièrement.",
        suggestions: ["Ich möchte eines Tages Berlin und München besuchen.", "Ich lerne für meine Arbeit und meine Reisen.", "Stell mir bitte eine neue Frage!"],
      },
    };

    const fb = smartFallbacks[language] || smartFallbacks["Espagnol"];
    return res.json({
      reply: fb.reply,
      translation: fb.translation,
      correction: null,
      suggestions: fb.suggestions,
      xpAwarded: 20,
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
