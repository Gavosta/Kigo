import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Persistent Database Directory & JSON Store
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "user_progress_db.json");

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(
    DB_FILE,
    JSON.stringify({ users: {}, meta: { version: 1, createdAt: Date.now() } }, null, 2),
    "utf-8"
  );
}

function readDatabase(): { users: Record<string, any>; meta: any } {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(content);
    }
  } catch (err) {
    console.error("Error reading progress DB:", err);
  }
  return { users: {}, meta: { version: 1, createdAt: Date.now() } };
}

function writeDatabase(data: { users: Record<string, any>; meta: any }): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing progress DB:", err);
  }
}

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
// Authentification Google + session Kigo signée
// ---------------------------------------------------------------------------
// GOOGLE_CLIENT_ID : ID client OAuth "Application Web" (peut en contenir plusieurs, séparés par des virgules)
const GOOGLE_CLIENT_IDS = (process.env.GOOGLE_CLIENT_ID || "")
  .split(",")
  .map((v) => v.trim())
  .filter(Boolean);
const googleClient = new OAuth2Client();

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  (() => {
    console.warn(
      "SESSION_SECRET non défini : un secret temporaire est utilisé, les sessions seront invalidées à chaque redémarrage."
    );
    return crypto.randomBytes(32).toString("hex");
  })();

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
    return res.status(401).json({ error: "Connexion Google requise ou session expirée" });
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

// Database sync endpoints (authentifiés : le compte vient de la session, pas du corps de la requête)
app.post("/api/progress/sync", requireAuth, (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !payload.stats) {
      return res.status(400).json({ error: "Données de progression requises" });
    }

    const email: string = (req as any).kigoUser.email;
    payload.stats.email = email;

    const db = readDatabase();
    db.users[email] = {
      ...payload,
      updatedAt: Date.now(),
      syncServerTimestamp: Date.now(),
    };
    db.meta.lastSync = Date.now();
    writeDatabase(db);

    return res.json({
      success: true,
      timestamp: Date.now(),
      email,
      message: "Progression sauvegardée avec succès dans la base de données Kigo.",
    });
  } catch (err: any) {
    console.error("Error syncing progress to DB:", err);
    return res.status(500).json({ error: "Erreur lors de la synchronisation BDD", details: err?.message });
  }
});

app.get("/api/progress/me", requireAuth, (req, res) => {
  try {
    const email: string = (req as any).kigoUser.email;
    const db = readDatabase();
    return res.json({ success: true, data: db.users[email] || null });
  } catch (err: any) {
    console.error("Error fetching progress from DB:", err);
    return res.status(500).json({ error: "Erreur lors de la récupération BDD", details: err?.message });
  }
});

app.get("/api/progress-status", (_req, res) => {
  const db = readDatabase();
  const userCount = Object.keys(db.users || {}).length;
  return res.json({
    status: "online",
    storageType: "persistent_json_db",
    totalAccounts: userCount,
    lastSync: db.meta?.lastSync || null,
  });
});

// Lazy-initialized Gemini client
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

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    appName: "Kigo",
  });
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
          reply: "¡Hola! Muy bien. ¿Qué te gustaría tomar hoy en la cafetería?",
          translation: "Bonjour ! Très bien. Que souhaiteriez-vous prendre aujourd'hui au café ?",
          suggestions: ["Un café con leche, por favor.", "¿Qué postres tienen?", "¿Cuánto cuesta?"],
        },
        Anglais: {
          reply: "Hello there! That's wonderful. Would you like a coffee or some tea to start?",
          translation: "Bonjour ! C'est super. Souhaitez-vous un café ou un thé pour commencer ?",
          suggestions: ["I'd like an iced coffee, please.", "Can I see the menu?", "How much is that?"],
        },
        Japonais: {
          reply: "こんにちは！いらっしゃいませ。何にしますか？",
          translation: "Bonjour ! Bienvenue. Que désirez-vous ?",
          suggestions: ["お茶をください (Du thé s'il vous plaît)", "おすすめは何ですか？ (Quelle est la recommandation ?)", "いくらですか？ (Combien ça coûte ?)"],
        },
        Italien: {
          reply: "Ciao! Piacere di conoscerti. Cosa posso portarti oggi?",
          translation: "Salut ! Ravi de te rencontrer. Que puis-je t'apporter aujourd'hui ?",
          suggestions: ["Un espresso, per favore.", "Cosa c'è di buono oggi?", "Il conto, per favore."],
        },
        Allemand: {
          reply: "Hallo! Willkommen. Was darf ich Ihnen bringen?",
          translation: "Bonjour ! Bienvenue. Que puis-je vous apporter ?",
          suggestions: ["Einen Kaffee, bitte.", "Haben Sie die Speisekarte?", "Wie viel kostet das?"],
        },
      };

      const fallback = defaultReplies[language] || defaultReplies["Espagnol"];
      return res.json({
        reply: fallback.reply,
        translation: fallback.translation,
        correction: null,
        suggestions: fallback.suggestions,
        xpAwarded: 15,
        streakBonus: true,
      });
    }

    // Build system instruction tailored to Kigo's gamified language coaching
    const systemInstruction = `Tu es Kigo, un coach d'apprentissage de langue bienveillant, enthousiaste et interactif.
La langue cible apprise par l'utilisateur est : ${language}.
Le scénario actuel de jeu de rôle est : ${scenario}.
Le niveau de l'utilisateur est : ${userLevel}.

Règles impératives :
1. Réponds TOUJOURS dans la langue cible (${language}) avec 1 ou 2 phrases claires, naturelles et adaptées au niveau ${userLevel}.
2. Reste dans ton personnage lié au scénario (${scenario}).
3. Analyse le message de l'utilisateur. S'il y a une faute de grammaire, de vocabulaire ou de conjugaison, formule une correction constructive et brève en français. Si le message est correct, mets la correction à null.
4. Fournis une traduction fidèle de ta réponse en français pour aider l'utilisateur.
5. Propose 3 suggestions de réponses rapides que l'utilisateur pourrait dire pour continuer la conversation dans la langue cible.
6. Réponds STRICTEMENT sous format JSON valide respectant ce schéma :
{
  "reply": "Ta réponse dans la langue cible",
  "translation": "La traduction française de ta réponse",
  "correction": "Correction et conseil en français (ou null si aucune erreur)",
  "suggestions": ["Suggestion 1 dans la langue cible", "Suggestion 2", "Suggestion 3"]
}`;

    const formattedHistory = Array.isArray(history)
      ? history.slice(-6).map((h: { sender: string; text: string }) => `${h.sender === "user" ? "Utilisateur" : "Kigo"}: ${h.text}`).join("\n")
      : "";

    const userPrompt = `${formattedHistory ? `Historique récent :\n${formattedHistory}\n\n` : ""}Dernier message de l'apprenant : "${message}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.7,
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
        suggestions: ["Continuer"],
      };
    }

    return res.json({
      reply: parsed.reply || "¡Genial!",
      translation: parsed.translation || "Génial !",
      correction: parsed.correction || null,
      suggestions: parsed.suggestions && Array.isArray(parsed.suggestions) ? parsed.suggestions : ["Bien sûr !"],
      xpAwarded: 20,
    });
  } catch (error: any) {
    console.warn("Gemini API call notice:", error?.message || error);

    // Contextual fallback response so the interactive learning experience is never blocked
    const language = req.body?.language || "Espagnol";
    const smartFallbacks: Record<string, { reply: string; translation: string; suggestions: string[] }> = {
      Espagnol: {
        reply: "¡Muy bien dicho! Me encanta conversar contigo. ¿Te gustaría practicar otra frase?",
        translation: "Très bien dit ! J'adore discuter avec toi. Aimerais-tu pratiquer une autre phrase ?",
        suggestions: ["¡Sí, me gustaría!", "¿Qué me recomiendas decir?", "Quiero aprender más vocabulario."],
      },
      Anglais: {
        reply: "That sounds wonderful! You are making great progress today. Shall we continue?",
        translation: "C'est formidable ! Tu fais d'excellents progrès aujourd'hui. Continuons-nous ?",
        suggestions: ["Yes, let's keep going!", "Can you teach me a new word?", "How is my grammar?"],
      },
      Japonais: {
        reply: "とても上手ですね！楽しくお話ししましょう。",
        translation: "C'est très bien ! Parlons ensemble avec plaisir.",
        suggestions: ["はい、がんばります (Oui, je fais de mon mieux)", "もっと教えてください (Apprenez-moi en plus)"],
      },
      Italien: {
        reply: "Molto bene! Il tuo italiano migliora giorno dopo giorno. Cosa ne pensi?",
        translation: "Très bien ! Ton italien s'améliore de jour en jour. Qu'en penses-tu ?",
        suggestions: ["Grazie mille!", "Adoro parlare in italiano.", "Possiamo continuare?"],
      },
      Allemand: {
        reply: "Sehr gut gemacht! Dein Deutsch wird immer flüssiger. Was möchtest du als Nächstes üben?",
        translation: "Très bien fait ! Ton allemand devient de plus en plus fluide. Que souhaites-tu pratiquer ensuite ?",
        suggestions: ["Ich möchte mehr sprechen.", "Gibt es ein neues Wort für mich?", "Danke für die Hilfe!"],
      },
    };

    const fb = smartFallbacks[language] || smartFallbacks["Espagnol"];
    return res.json({
      reply: fb.reply,
      translation: fb.translation,
      correction: null,
      suggestions: fb.suggestions,
      xpAwarded: 15,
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
