export type ActiveSection =
  | "dashboard"
  | "scanner"
  | "market"
  | "history"
  | "assistant";

export interface DistrictOption {
  id: string;
  name: string;
  region: string;
  country: string;
  currency: string;
  lat: number;
  lon: number;
  majorCrops: string[];
}

export interface TelemetryData {
  observedAt: string;
  temperature: number;
  soilTemperature: number;
  humidity: number;
  soilMoisture: number;
  soilMoistureRaw: number;
  windSpeed: number;
  windDirectionDeg: number;
  windDirectionCompass: string;
  precipitation: number;
  hourly: Array<{
    time: string;
    humidity: number;
    soilMoisture: number;
    windSpeed: number;
    temperature: number;
  }>;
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

export interface MarketPriceRow {
  crop: string;
  variety: string;
  districtPrice: string;
  globalPrice: string;
  unit: string;
  changePercent: number;
  trend: "up" | "down" | "stable";
  marketCenter: string;
  demandOutlook: string;
}

export interface MarketPricesResponse {
  districtName: string;
  currency: string;
  updatedAt: string;
  summary: string;
  prices: MarketPriceRow[];
  sources: Array<{ title: string; uri: string }>;
  upstreamNotice?: string;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}
