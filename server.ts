import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const VALID_WEATHERS = ["rain", "sunny", "snow", "night", "cloudy"] as const;
type WeatherType = (typeof VALID_WEATHERS)[number];

interface WeatherRequestBody {
  ectsCollected?: unknown;
  zone?: unknown;
  currentWeather?: unknown;
  elapsedSeconds?: unknown;
  forceChange?: unknown;
}

interface WeatherDecision {
  weather: WeatherType;
  label: string;
  description: string;
  professorQuote: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isRetryableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = (err as { status?: number }).status;
  return status === 429 || (typeof status === "number" && status >= 500);
}

async function generateWeatherWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  systemInstruction: string
): Promise<WeatherDecision> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              weather: {
                type: Type.STRING,
                enum: ["rain", "sunny", "snow", "night", "cloudy"],
                description:
                  "Wybrany stan pogody na kampusie ALK: rain, sunny, snow, night lub cloudy.",
              },
              label: {
                type: Type.STRING,
                description:
                  "Krótka polska nazwa pogody (2-3 słowa), np. Deszczowa szaruga.",
              },
              description: {
                type: Type.STRING,
                description:
                  "Krótki opis wpływu pogody na grę po polsku (maks. 110 znaków).",
              },
              professorQuote: {
                type: Type.STRING,
                description:
                  "Krótka, zabawna kwestia Prof. Egzaminatora z ALK w cudzysłowie „...” dopasowana do wybranej pogody.",
              },
            },
            required: ["weather", "label", "description", "professorQuote"],
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      const parsed = JSON.parse(rawText) as Partial<WeatherDecision>;

      if (
        !parsed.weather ||
        !VALID_WEATHERS.includes(parsed.weather as WeatherType) ||
        typeof parsed.label !== "string" ||
        typeof parsed.description !== "string" ||
        typeof parsed.professorQuote !== "string"
      ) {
        throw new Error("Nieprawidłowa struktura odpowiedzi z modelu Gemini.");
      }

      return {
        weather: parsed.weather as WeatherType,
        label: parsed.label.slice(0, 60),
        description: parsed.description.slice(0, 140),
        professorQuote: parsed.professorQuote.slice(0, 180),
      };
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableError(err)) {
        await new Promise((r) => setTimeout(r, 450 * attempt));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "16kb" }));

  app.post("/api/weather", async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "Brak klucza GEMINI_API_KEY po stronie serwera. Skonfiguruj go w Settings > Secrets.",
      });
      return;
    }

    const body = (req.body ?? {}) as WeatherRequestBody;
    const ectsCollected =
      typeof body.ectsCollected === "number" && Number.isFinite(body.ectsCollected)
        ? Math.max(0, Math.min(30, Math.floor(body.ectsCollected)))
        : 0;
    const elapsedSeconds =
      typeof body.elapsedSeconds === "number" && Number.isFinite(body.elapsedSeconds)
        ? Math.max(0, Math.min(3600, Math.floor(body.elapsedSeconds)))
        : 0;
    const zone =
      typeof body.zone === "string"
        ? body.zone.replace(/[\r\n\t]/g, " ").slice(0, 80)
        : "Zielone Patio ALK";
    const currentWeather =
      typeof body.currentWeather === "string" &&
      VALID_WEATHERS.includes(body.currentWeather as WeatherType)
        ? (body.currentWeather as WeatherType)
        : "cloudy";
    const forceChange = Boolean(body.forceChange);

    const systemInstruction = [
      "Jesteś Mistrzem Pogody i Narratorem gry 'Kozminski Escape: Polowanie na ECTS' na kampusie Akademii Leona Koźmińskiego (ALK) w Warszawie.",
      "Wybierasz jeden z pięciu stanów pogody, aby dynamicznie urozmaicić rozgrywkę:",
      "- rain: Deszczowa szaruga, śliska posadzka na Patio ALK (zmniejszone tarcie), narzekający profesor.",
      "- sunny: Złociste promienie słońca, pewny chód studenta i łagodniejszy egzaminator.",
      "- snow: Prószący śnieg i zimowe zaspy wokół Budynku D.",
      "- night: Nocne zakuwanie w bibliotece pod osłoną gwiazd.",
      "- cloudy: Umiarkowana aura i standardowe warunki na kampusie.",
      "Zwracaj wyłącznie poprawny JSON zgodny ze schematem. Kwestia profesora musi być krótka, humorystyczna i osadzona w realiach ALK.",
    ].join("\n");

    const prompt = [
      `Aktualny stan gry: zdobyte ECTS = ${ectsCollected}/30, czas ucieczki = ${elapsedSeconds}s, strefa studenta = "${zone}", obecna pogoda = "${currentWeather}".`,
      forceChange
        ? `Gracz poprosił o zmianę aury — wybierz pogodę INNĄ niż "${currentWeather}", aby poczuł wyraźną zmianę warunków na kampusie.`
        : `Wybierz dynamicznie pogodę pasującą do sytuacji na kampusie (możesz zmienić aurę względem "${currentWeather}").`,
      `Losowy impuls atmosferyczny: ${Math.floor(Math.random() * 10000)}.`,
    ].join("\n");

    try {
      const decision = await generateWeatherWithRetry(ai, prompt, systemInstruction);
      res.json(decision);
    } catch (err) {
      const status =
        err && typeof err === "object" && typeof (err as { status?: number }).status === "number"
          ? (err as { status: number }).status
          : 502;
      const message =
        err instanceof Error ? err.message : "Nie udało się pobrać decyzji pogodowej z Gemini.";
      console.error("[/api/weather] Gemini error:", message);
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: `Błąd usługi Gemini: ${message}`,
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Kozminski Escape server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
