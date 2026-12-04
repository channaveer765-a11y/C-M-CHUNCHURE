import crypto from "crypto";
import fs from "fs";
import path from "path";

export interface UserProfile {
  id: string;
  name: string;
  contactType: "mobile" | "email";
  contactValue: string;
  verified: boolean;
  verifiedAt: string;
  districtId: string;
  language: string;
  farmSizeAcres: number;
  primaryCrops: string[];
  securityPinEnabled: boolean;
  updatedAt: string;
}

export interface ScanRecord {
  id: string;
  ownerId: string;
  createdAt: string;
  mediaType: "photo" | "video" | "sample";
  thumbnailDataUrl?: string;
  districtId: string;
  districtName: string;
  language: string;
  cropName: string;
  cropScientificName: string;
  healthPercentage: number;
  affectedPercentage: number;
  confidencePercentage: number;
  conditionName: string;
  severity: "healthy" | "mild" | "moderate" | "severe";
  visualSymptoms: string;
  treatmentSteps: string[];
  recommendedFertilizer: {
    name: string;
    npkRatio: string;
    category: "npk_granular" | "bio_fungicide" | "potash_micronutrient";
    dosage: string;
    applicationTiming: string;
    whyRecommended: string;
  };
  climateAdvisory: string;
  telemetrySnapshot?: {
    humidity?: number;
    soilMoisture?: number;
    windSpeed?: number;
    windDirection?: string;
    temperature?: number;
  };
  upstreamNotice?: string;
}

interface OtpChallenge {
  challengeId: string;
  contactType: "mobile" | "email";
  contactValue: string;
  normalizedContact: string;
  otpHash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
}

const DATA_DIR = path.resolve(process.cwd(), ".smartai-data");
const USERS_FILE = path.resolve(DATA_DIR, "users.json");
const SCANS_FILE = path.resolve(DATA_DIR, "scans.json");

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString("hex");

const otpChallenges = new Map<string, OtpChallenge>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  ensureDataDir();
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Invalid data path");
  }
  if (!fs.existsSync(resolved)) {
    return fallback;
  }
  try {
    const raw = fs.readFileSync(resolved, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile<T>(filePath: string, data: T): void {
  ensureDataDir();
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Invalid data path");
  }
  const tmpPath = `${resolved}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmpPath, resolved);
}

export function normalizeContact(
  contactType: "mobile" | "email",
  rawValue: string
): string {
  const trimmed = rawValue.trim();
  if (contactType === "email") {
    return trimmed.toLowerCase();
  }
  const digits = trimmed.replace(/[^\d+]/g, "");
  return digits.startsWith("+") ? digits : `+${digits}`;
}

export function maskContact(
  contactType: "mobile" | "email",
  value: string
): string {
  if (contactType === "email") {
    const [local, domain] = value.split("@");
    if (!local || !domain) return value;
    const prefix = local.slice(0, 2);
    return `${prefix}***@${domain}`;
  }
  if (value.length <= 4) return value;
  return `${value.slice(0, 3)}****${value.slice(-3)}`;
}

export function createOtpChallenge(
  contactType: "mobile" | "email",
  contactValue: string
): { challengeId: string; otp: string; maskedContact: string; expiresInSeconds: number } {
  const now = Date.now();
  for (const [key, ch] of otpChallenges.entries()) {
    if (ch.expiresAt < now) {
      otpChallenges.delete(key);
    }
  }

  const normalized = normalizeContact(contactType, contactValue);
  const otp = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString("hex");
  const otpHash = crypto.scryptSync(otp, salt, 32).toString("hex");
  const challengeId = crypto.randomUUID();

  otpChallenges.set(challengeId, {
    challengeId,
    contactType,
    contactValue: contactValue.trim(),
    normalizedContact: normalized,
    otpHash,
    salt,
    expiresAt: now + 5 * 60 * 1000,
    attempts: 0,
  });

  return {
    challengeId,
    otp,
    maskedContact: maskContact(contactType, normalized),
    expiresInSeconds: 300,
  };
}

export function verifyOtpChallenge(
  challengeId: string,
  otp: string,
  profileExtras?: {
    name?: string;
    districtId?: string;
    language?: string;
  }
): { user: UserProfile; token: string } {
  const challenge = otpChallenges.get(challengeId);
  if (!challenge) {
    throw new Error("Verification challenge expired or not found. Please request a new OTP.");
  }
  if (Date.now() > challenge.expiresAt) {
    otpChallenges.delete(challengeId);
    throw new Error("OTP code has expired. Please request a new code.");
  }
  challenge.attempts += 1;
  if (challenge.attempts > 5) {
    otpChallenges.delete(challengeId);
    throw new Error("Too many invalid OTP attempts. Please request a new code.");
  }

  const cleanOtp = otp.trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw new Error("Please enter a valid 6-digit OTP code.");
  }

  const derived = crypto.scryptSync(cleanOtp, challenge.salt, 32);
  const stored = Buffer.from(challenge.otpHash, "hex");
  if (derived.length !== stored.length || !crypto.timingSafeEqual(derived, stored)) {
    throw new Error("Incorrect OTP code. Please double-check and try again.");
  }

  otpChallenges.delete(challengeId);

  const users = readJsonFile<Record<string, UserProfile>>(USERS_FILE, {});
  const existing = Object.values(users).find(
    (u) =>
      u.contactType === challenge.contactType &&
      normalizeContact(u.contactType, u.contactValue) === challenge.normalizedContact
  );

  const nowIso = new Date().toISOString();
  const user: UserProfile = existing
    ? {
        ...existing,
        name: profileExtras?.name?.trim() || existing.name,
        districtId: profileExtras?.districtId || existing.districtId,
        language: profileExtras?.language || existing.language,
        verified: true,
        verifiedAt: nowIso,
        updatedAt: nowIso,
      }
    : {
        id: `usr_${crypto.randomUUID().slice(0, 12)}`,
        name:
          profileExtras?.name?.trim() ||
          (challenge.contactType === "email"
            ? challenge.normalizedContact.split("@")[0]
            : `Farmer ${challenge.normalizedContact.slice(-4)}`),
        contactType: challenge.contactType,
        contactValue: challenge.normalizedContact,
        verified: true,
        verifiedAt: nowIso,
        districtId: profileExtras?.districtId || "bengaluru-rural",
        language: profileExtras?.language || "en",
        farmSizeAcres: 5,
        primaryCrops: ["Tomato", "Rice", "Wheat"],
        securityPinEnabled: true,
        updatedAt: nowIso,
      };

  users[user.id] = user;
  writeJsonFile(USERS_FILE, users);

  const token = signSessionToken(user.id);
  return { user, token };
}

export function signSessionToken(userId: string): string {
  const payload = {
    sub: userId,
    iat: Date.now(),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): UserProfile | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as {
      sub: string;
      exp: number;
    };
    if (!payload.sub || Date.now() > payload.exp) {
      return null;
    }
    const users = readJsonFile<Record<string, UserProfile>>(USERS_FILE, {});
    return users[payload.sub] || null;
  } catch {
    return null;
  }
}

export function updateUserProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, "name" | "districtId" | "language" | "farmSizeAcres" | "primaryCrops" | "securityPinEnabled">>
): UserProfile {
  const users = readJsonFile<Record<string, UserProfile>>(USERS_FILE, {});
  const current = users[userId];
  if (!current) {
    throw new Error("User profile not found");
  }
  const updated: UserProfile = {
    ...current,
    name: typeof updates.name === "string" && updates.name.trim() ? updates.name.trim().slice(0, 80) : current.name,
    districtId: typeof updates.districtId === "string" ? updates.districtId.slice(0, 64) : current.districtId,
    language: typeof updates.language === "string" ? updates.language.slice(0, 16) : current.language,
    farmSizeAcres:
      typeof updates.farmSizeAcres === "number" && Number.isFinite(updates.farmSizeAcres)
        ? Math.max(0.1, Math.min(100000, updates.farmSizeAcres))
        : current.farmSizeAcres,
    primaryCrops: Array.isArray(updates.primaryCrops)
      ? updates.primaryCrops.filter((c) => typeof c === "string").slice(0, 12)
      : current.primaryCrops,
    securityPinEnabled:
      typeof updates.securityPinEnabled === "boolean"
        ? updates.securityPinEnabled
        : current.securityPinEnabled,
    updatedAt: new Date().toISOString(),
  };
  users[userId] = updated;
  writeJsonFile(USERS_FILE, users);
  return updated;
}

export function getScansForOwner(ownerId: string): ScanRecord[] {
  const allScans = readJsonFile<ScanRecord[]>(SCANS_FILE, []);
  return allScans
    .filter((s) => s.ownerId === ownerId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function saveScanRecord(record: ScanRecord): ScanRecord {
  const allScans = readJsonFile<ScanRecord[]>(SCANS_FILE, []);
  const next = [record, ...allScans].slice(0, 500);
  writeJsonFile(SCANS_FILE, next);
  return record;
}

export function deleteScanRecord(scanId: string, ownerId: string): boolean {
  const allScans = readJsonFile<ScanRecord[]>(SCANS_FILE, []);
  const filtered = allScans.filter((s) => !(s.id === scanId && s.ownerId === ownerId));
  if (filtered.length === allScans.length) return false;
  writeJsonFile(SCANS_FILE, filtered);
  return true;
}

export function migrateGuestScansToUser(guestId: string, userId: string): number {
  const allScans = readJsonFile<ScanRecord[]>(SCANS_FILE, []);
  let moved = 0;
  const updated = allScans.map((s) => {
    if (s.ownerId === guestId) {
      moved += 1;
      return { ...s, ownerId: userId };
    }
    return s;
  });
  if (moved > 0) {
    writeJsonFile(SCANS_FILE, updated);
  }
  return moved;
}
