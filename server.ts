import "dotenv/config";
import crypto from "crypto";
import express, { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";
import {
  analyzeCropMedia,
  chatWithFarmerAssistant,
  fetchLiveMarketPrices,
  generateAssistantSpeech,
  transcribeFarmerAudio,
} from "./server/gemini.ts";
import {
  createOtpChallenge,
  deleteScanRecord,
  getScansForOwner,
  migrateGuestScansToUser,
  saveScanRecord,
  ScanRecord,
  updateUserProfile,
  UserProfile,
  verifyOtpChallenge,
  verifySessionToken,
} from "./server/store.ts";

const PORT = 3000;

function extractBearerUser(req: Request): UserProfile | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return verifySessionToken(token);
}

function resolveWorkspaceOwner(req: Request): string {
  const user = extractBearerUser(req);
  if (user) {
    return user.id;
  }
  const rawGuest = req.headers["x-workspace-id"];
  if (typeof rawGuest === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(rawGuest)) {
    return `guest_${rawGuest}`;
  }
  return "guest_default";
}

function degreesToCompass(deg: number): string {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const idx = Math.round(((deg % 360) + 360) % 360 / 22.5) % 16;
  return dirs[idx];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  // Auth & Security OTP Routes
  app.post("/api/auth/request-otp", (req: Request, res: Response) => {
    try {
      const { contactType, contactValue } = req.body as {
        contactType?: string;
        contactValue?: string;
      };

      if (contactType !== "mobile" && contactType !== "email") {
        res.status(400).json({ error: "Contact type must be 'mobile' or 'email'." });
        return;
      }
      if (typeof contactValue !== "string" || contactValue.trim().length < 5) {
        res.status(400).json({ error: "Please enter a valid mobile number or Gmail address." });
        return;
      }

      const trimmed = contactValue.trim();
      if (contactType === "email") {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailRegex.test(trimmed) || trimmed.length > 120) {
          res.status(400).json({ error: "Please enter a valid email address." });
          return;
        }
      } else {
        const digitsOnly = trimmed.replace(/\D/g, "");
        if (digitsOnly.length < 7 || digitsOnly.length > 15) {
          res.status(400).json({ error: "Please enter a valid mobile number (7–15 digits)." });
          return;
        }
      }

      const challenge = createOtpChallenge(contactType, trimmed);
      res.json({
        challengeId: challenge.challengeId,
        maskedContact: challenge.maskedContact,
        expiresInSeconds: challenge.expiresInSeconds,
        deliveryMode: "instant-preview",
        previewOtp: challenge.otp,
      });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : "Failed to generate OTP.",
      });
    }
  });

  app.post("/api/auth/verify-otp", (req: Request, res: Response) => {
    try {
      const { challengeId, otp, name, districtId, language } = req.body as {
        challengeId?: string;
        otp?: string;
        name?: string;
        districtId?: string;
        language?: string;
      };

      if (typeof challengeId !== "string" || typeof otp !== "string") {
        res.status(400).json({ error: "Challenge ID and 6-digit OTP are required." });
        return;
      }

      const { user, token } = verifyOtpChallenge(challengeId, otp, {
        name: typeof name === "string" ? name : undefined,
        districtId: typeof districtId === "string" ? districtId : undefined,
        language: typeof language === "string" ? language : undefined,
      });

      const rawGuest = req.headers["x-workspace-id"];
      if (typeof rawGuest === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(rawGuest)) {
        migrateGuestScansToUser(`guest_${rawGuest}`, user.id);
      }

      res.json({ user, token });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : "OTP verification failed.",
      });
    }
  });

  app.get("/api/auth/me", (req: Request, res: Response) => {
    const user = extractBearerUser(req);
    if (!user) {
      res.status(401).json({ error: "Not authenticated." });
      return;
    }
    res.json({ user });
  });

  app.patch("/api/auth/profile", (req: Request, res: Response) => {
    const user = extractBearerUser(req);
    if (!user) {
      res.status(401).json({ error: "Authentication required to update profile." });
      return;
    }
    try {
      const updated = updateUserProfile(user.id, req.body);
      res.json({ user: updated });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : "Failed to update profile.",
      });
    }
  });

  // Live Microclimate Telemetry (Open-Meteo real-time soil moisture, humidity, wind direction & speed)
  app.get("/api/telemetry", async (req: Request, res: Response) => {
    try {
      const lat = Number(req.query.lat);
      const lon = Number(req.query.lon);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
        res.status(400).json({ error: "Valid latitude and longitude coordinates are required." });
        return;
      }

      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", lat.toFixed(4));
      url.searchParams.set("longitude", lon.toFixed(4));
      url.searchParams.set(
        "current",
        "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation,soil_moisture_0_to_1cm,soil_temperature_0cm"
      );
      url.searchParams.set(
        "hourly",
        "relative_humidity_2m,soil_moisture_0_to_1cm,wind_speed_10m,wind_direction_10m,temperature_2m"
      );
      url.searchParams.set("forecast_days", "1");
      url.searchParams.set("timezone", "auto");

      const upstream = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
      if (!upstream.ok) {
        throw new Error(`Weather telemetry provider returned ${upstream.status}`);
      }
      const data = (await upstream.json()) as {
        current?: {
          time: string;
          temperature_2m: number;
          relative_humidity_2m: number;
          wind_speed_10m: number;
          wind_direction_10m: number;
          precipitation: number;
          soil_moisture_0_to_1cm: number;
          soil_temperature_0cm: number;
        };
        hourly?: {
          time: string[];
          relative_humidity_2m: number[];
          soil_moisture_0_to_1cm: number[];
          wind_speed_10m: number[];
          wind_direction_10m: number[];
          temperature_2m: number[];
        };
      };

      const cur = data.current;
      if (!cur) {
        throw new Error("Telemetry readings unavailable for these coordinates.");
      }

      // Open-Meteo soil_moisture_0_to_1cm is in m³/m³ (typically 0.05 to 0.50). Convert to relative % capacity (0-100%)
      const soilPct = Math.max(
        5,
        Math.min(100, Math.round((cur.soil_moisture_0_to_1cm / 0.45) * 100))
      );

      const hourlyPoints = (data.hourly?.time ?? []).slice(0, 12).map((t, idx) => ({
        time: t,
        humidity: Math.round(data.hourly?.relative_humidity_2m?.[idx] ?? cur.relative_humidity_2m),
        soilMoisture: Math.max(
          5,
          Math.min(100, Math.round(((data.hourly?.soil_moisture_0_to_1cm?.[idx] ?? cur.soil_moisture_0_to_1cm) / 0.45) * 100))
        ),
        windSpeed: Number((data.hourly?.wind_speed_10m?.[idx] ?? cur.wind_speed_10m).toFixed(1)),
        temperature: Number((data.hourly?.temperature_2m?.[idx] ?? cur.temperature_2m).toFixed(1)),
      }));

      res.json({
        observedAt: cur.time,
        temperature: Number(cur.temperature_2m.toFixed(1)),
        soilTemperature: Number((cur.soil_temperature_0cm ?? cur.temperature_2m).toFixed(1)),
        humidity: Math.round(cur.relative_humidity_2m),
        soilMoisture: soilPct,
        soilMoistureRaw: Number(cur.soil_moisture_0_to_1cm.toFixed(3)),
        windSpeed: Number(cur.wind_speed_10m.toFixed(1)),
        windDirectionDeg: Math.round(cur.wind_direction_10m),
        windDirectionCompass: degreesToCompass(cur.wind_direction_10m),
        precipitation: Number((cur.precipitation ?? 0).toFixed(1)),
        hourly: hourlyPoints,
      });
    } catch (error) {
      res.status(502).json({
        error: error instanceof Error ? error.message : "Failed to load field telemetry.",
      });
    }
  });

  // AI Leaf Photo & Video Frame Analysis
  app.post("/api/analyze-crop", async (req: Request, res: Response) => {
    try {
      const {
        images,
        mediaType,
        languageName,
        languageCode,
        districtId,
        districtName,
        telemetry,
        thumbnailDataUrl,
      } = req.body as {
        images?: Array<{ mimeType: string; data: string }>;
        mediaType?: "photo" | "video" | "sample";
        languageName?: string;
        languageCode?: string;
        districtId?: string;
        districtName?: string;
        telemetry?: {
          humidity?: number;
          soilMoisture?: number;
          windSpeed?: number;
          windDirection?: string;
          temperature?: number;
        };
        thumbnailDataUrl?: string;
      };

      if (!Array.isArray(images) || images.length === 0 || images.length > 6) {
        res.status(400).json({ error: "Provide between 1 and 6 leaf/crop frames for analysis." });
        return;
      }

      for (const img of images) {
        if (typeof img.data !== "string" || img.data.length < 32) {
          res.status(400).json({ error: "Invalid media frame payload." });
          return;
        }
      }

      const validMediaType: "photo" | "video" | "sample" =
        mediaType === "video" || mediaType === "sample" ? mediaType : "photo";

      const analysis = await analyzeCropMedia({
        images,
        mediaType: validMediaType,
        languageName: typeof languageName === "string" && languageName ? languageName : "English",
        districtName: typeof districtName === "string" && districtName ? districtName : "Bengaluru Rural",
        telemetry,
      });

      const ownerId = resolveWorkspaceOwner(req);
      const record: ScanRecord = {
        id: `scan_${crypto.randomUUID().slice(0, 12)}`,
        ownerId,
        createdAt: new Date().toISOString(),
        mediaType: validMediaType,
        thumbnailDataUrl:
          typeof thumbnailDataUrl === "string" && thumbnailDataUrl.startsWith("data:image/")
            ? thumbnailDataUrl.slice(0, 400000)
            : undefined,
        districtId: typeof districtId === "string" ? districtId : "bengaluru-rural",
        districtName: typeof districtName === "string" ? districtName : "Bengaluru Rural",
        language: typeof languageCode === "string" ? languageCode : "en",
        ...analysis,
        telemetrySnapshot: telemetry,
      };

      saveScanRecord(record);
      res.json({ scan: record });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Failed to analyze crop media.",
      });
    }
  });

  // Scan History Endpoints
  app.get("/api/scans", (req: Request, res: Response) => {
    const ownerId = resolveWorkspaceOwner(req);
    const scans = getScansForOwner(ownerId);
    res.json({ scans });
  });

  app.delete("/api/scans/:id", (req: Request, res: Response) => {
    const ownerId = resolveWorkspaceOwner(req);
    const scanId = String(req.params.id || "");
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(scanId)) {
      res.status(400).json({ error: "Invalid scan ID." });
      return;
    }
    const removed = deleteScanRecord(scanId, ownerId);
    if (!removed) {
      res.status(404).json({ error: "Scan record not found." });
      return;
    }
    res.json({ deleted: true });
  });

  // Live District & Global Crop Market Prices (Google Search Grounding)
  app.post("/api/market-prices", async (req: Request, res: Response) => {
    try {
      const { districtName, country, currency, languageName, cropFilter } = req.body as {
        districtName?: string;
        country?: string;
        currency?: string;
        languageName?: string;
        cropFilter?: string;
      };

      const result = await fetchLiveMarketPrices({
        districtName: typeof districtName === "string" && districtName ? districtName : "Bengaluru Rural",
        country: typeof country === "string" && country ? country : "India",
        currency: typeof currency === "string" && currency ? currency : "INR",
        languageName: typeof languageName === "string" && languageName ? languageName : "English",
        cropFilter: typeof cropFilter === "string" ? cropFilter.slice(0, 80) : undefined,
      });

      res.json(result);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Failed to fetch live market prices.",
      });
    }
  });

  // Multilingual Farmer Assistant (Chat + TTS + Voice Transcription)
  app.post("/api/assistant/chat", async (req: Request, res: Response) => {
    try {
      const { message, languageName, districtName, history, telemetry, latestScanSummary } = req.body as {
        message?: string;
        languageName?: string;
        districtName?: string;
        history?: Array<{ role: "user" | "model"; text: string }>;
        telemetry?: {
          humidity?: number;
          soilMoisture?: number;
          windSpeed?: number;
          windDirection?: string;
          temperature?: number;
        };
        latestScanSummary?: string;
      };

      if (typeof message !== "string" || !message.trim()) {
        res.status(400).json({ error: "Message is required." });
        return;
      }

      const reply = await chatWithFarmerAssistant({
        message: message.trim().slice(0, 2000),
        languageName: typeof languageName === "string" && languageName ? languageName : "English",
        districtName: typeof districtName === "string" && districtName ? districtName : "Bengaluru Rural",
        history: Array.isArray(history) ? history : [],
        telemetry,
        latestScanSummary: typeof latestScanSummary === "string" ? latestScanSummary : undefined,
      });

      res.json({ reply });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Assistant reply failed.",
      });
    }
  });

  app.post("/api/assistant/tts", async (req: Request, res: Response) => {
    try {
      const { text } = req.body as { text?: string };
      if (typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Text is required for speech generation." });
        return;
      }
      const audioBase64 = await generateAssistantSpeech({ text: text.trim() });
      res.json({ audioBase64, mimeType: "audio/wav" });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Speech generation failed.",
      });
    }
  });

  app.post("/api/assistant/transcribe", async (req: Request, res: Response) => {
    try {
      const { audioBase64, mimeType, languageName } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        languageName?: string;
      };
      if (typeof audioBase64 !== "string" || audioBase64.length < 20) {
        res.status(400).json({ error: "Audio payload is required." });
        return;
      }
      const transcript = await transcribeFarmerAudio({
        audioBase64,
        mimeType: typeof mimeType === "string" ? mimeType : "audio/webm",
        languageName: typeof languageName === "string" && languageName ? languageName : "English",
      });
      res.json({ transcript });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Audio transcription failed.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SmartAi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
