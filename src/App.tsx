import {
  ArrowRight,
  Camera,
  History,
  MessageSquareText,
  Share2,
  ShieldCheck,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FarmerAssistantPanel } from "./components/FarmerAssistantPanel";
import { HistoryPanel } from "./components/HistoryPanel";
import { LeafVideoScanner } from "./components/LeafVideoScanner";
import { MarketPricesPanel } from "./components/MarketPricesPanel";
import { MicroclimatePanel } from "./components/MicroclimatePanel";
import { SecurityModal } from "./components/SecurityModal";
import { ShareModal } from "./components/ShareModal";
import { SmartImage } from "./components/SmartImage";
import { TopBar } from "./components/TopBar";
import { WorkspaceToolbar } from "./components/WorkspaceToolbar";
import { DISTRICTS, FERTILIZER_IMAGES, HERO_IMAGE, SMARTAI_LOGO_IMAGE } from "./data/districts";
import { getLanguageOption, getStrings } from "./data/i18n";
import { ActiveSection, DistrictOption, ScanRecord, TelemetryData, UserProfile } from "./types";

function generateGuestWorkspaceId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>("dashboard");
  const [languageCode, setLanguageCode] = useState<string>("en");
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictOption>(DISTRICTS[0]);

  // Ephemeral in-memory authentication state (never written to localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [guestWorkspaceId] = useState<string>(() => generateGuestWorkspaceId());
  const [securityModalOpen, setSecurityModalOpen] = useState(false);

  // Microclimate Telemetry
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [telemetryLoading, setTelemetryLoading] = useState(false);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Stored Scan History
  const [scans, setScans] = useState<ScanRecord[]>([]);

  const strings = useMemo(() => getStrings(languageCode), [languageCode]);
  const langObj = useMemo(() => getLanguageOption(languageCode), [languageCode]);

  const fetchTelemetry = useCallback(async (lat: number, lon: number) => {
    setTelemetryLoading(true);
    setTelemetryError(null);
    try {
      const res = await fetch(`/api/telemetry?lat=${lat}&lon=${lon}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Telemetry unavailable.");
      }
      setTelemetry(data);
    } catch (err) {
      setTelemetryError(err instanceof Error ? err.message : "Failed to load microclimate telemetry.");
    } finally {
      setTelemetryLoading(false);
    }
  }, []);

  const fetchScans = useCallback(async () => {
    try {
      const headers: Record<string, string> = {
        "x-workspace-id": guestWorkspaceId,
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch("/api/scans", { headers });
      if (res.ok) {
        const data = (await res.json()) as { scans: ScanRecord[] };
        setScans(data.scans || []);
      }
    } catch {
      // Ignore transient load error on initial mount
    }
  }, [authToken, guestWorkspaceId]);

  useEffect(() => {
    fetchTelemetry(selectedDistrict.lat, selectedDistrict.lon);
  }, [selectedDistrict.lat, selectedDistrict.lon, fetchTelemetry]);

  useEffect(() => {
    fetchScans();
  }, [fetchScans]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setTelemetryError("Browser geolocation is not supported.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let nearest = DISTRICTS[0];
        let bestDist = Infinity;
        for (const d of DISTRICTS) {
          const dist = distanceKm(latitude, longitude, d.lat, d.lon);
          if (dist < bestDist) {
            bestDist = dist;
            nearest = d;
          }
        }
        setSelectedDistrict({
          ...nearest,
          id: `gps-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
          name: bestDist < 1.2 ? nearest.name : `GPS Field (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`,
          lat: latitude,
          lon: longitude,
        });
        setGpsLoading(false);
      },
      (err) => {
        setTelemetryError(`GPS permission unavailable (${err.message}). Using selected district coordinates.`);
        setGpsLoading(false);
      },
      { timeout: 8000 }
    );
  };

  const handleScanComplete = (scan: ScanRecord) => {
    setScans((prev) => [scan, ...prev]);
  };

  const handleDeleteScan = async (id: string) => {
    const headers: Record<string, string> = {
      "x-workspace-id": guestWorkspaceId,
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    const res = await fetch(`/api/scans/${id}`, { method: "DELETE", headers });
    if (res.ok) {
      setScans((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const handleAuthenticated = (verifiedUser: UserProfile, token: string) => {
    setUser(verifiedUser);
    setAuthToken(token);
  };

  const handleSignOut = () => {
    setUser(null);
    setAuthToken(null);
  };

  const [guestName, setGuestName] = useState<string>("Farmer");
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [tempNameInput, setTempNameInput] = useState<string>("");

  const displayName = user?.name || guestName;

  const handleOpenNameEditor = () => {
    setTempNameInput(displayName);
    setIsEditingName(true);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tempNameInput.trim();
    if (!trimmed) return;
    if (user && authToken) {
      try {
        const res = await fetch("/api/auth/profile", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ name: trimmed }),
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch {
        // Fallback to local
      }
    } else {
      setGuestName(trimmed);
    }
    setIsEditingName(false);
  };

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const getPublicShareUrl = () => {
    if (typeof window === "undefined") {
      return "https://ais-pre-vgogoybt3fynbledqjhudh-1028520308696.asia-east1.run.app";
    }
    const origin = window.location.origin;
    if (origin.includes("ais-dev-")) {
      return origin.replace("ais-dev-", "ais-pre-");
    }
    return origin;
  };

  const handleShareLink = () => {
    setIsShareModalOpen(true);
  };

  const latestScan = scans[0] || null;

  return (
    <div dir={langObj.dir || "ltr"} className="min-h-screen flex flex-col bg-[#f7f8f6] text-[#111915]">
      {shareToast && (
        <div className="bg-[#14532d] text-white px-4 py-2.5 text-center text-xs font-medium flex items-center justify-center gap-2 animate-in fade-in duration-200">
          <span>{shareToast}</span>
          <button
            type="button"
            onClick={() => setShareToast(null)}
            className="ml-3 underline opacity-80 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        strings={strings}
        user={user}
        onOpenSecurity={() => setSecurityModalOpen(true)}
      />

      <WorkspaceToolbar
        languageCode={languageCode}
        onChangeLanguage={setLanguageCode}
        selectedDistrict={selectedDistrict}
        onChangeDistrict={setSelectedDistrict}
        onUseGps={handleUseGps}
        gpsLoading={gpsLoading}
        onShareLink={handleShareLink}
        strings={strings}
      />

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {activeSection === "dashboard" && (
          <>
            {/* Welcome Banner with Farmer Name & Project Logo */}
            <section className="bg-white border border-[#dce2da] rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-5">
              <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-[#dce2da] bg-white p-1 shrink-0 flex items-center justify-center">
                  <img
                    src={SMARTAI_LOGO_IMAGE}
                    alt="SmartAi Project Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#15803d]">
                    <span>SmartAi Agriculture</span>
                    <span aria-hidden="true" className="text-[#cfd8cd]">·</span>
                    <span className="text-[#526058] font-normal normal-case">
                      {selectedDistrict.name}, {selectedDistrict.region}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111915] mt-0.5 truncate">
                    Welcome, {displayName}!
                  </h2>
                  <p className="text-xs sm:text-sm text-[#526058] mt-1">
                    {user ? (
                      <span>Verified Farmer Account · Farm: {user.farmSizeAcres} Acres · Crops: {user.primaryCrops.join(", ")}</span>
                    ) : (
                      <span>AI crop diagnostics, leaf health analysis, microclimate sensors, and market rates ready for your farm.</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenNameEditor}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111915] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg hover:bg-[#eef1ed] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#15803d]" />
                  <span>Update Name</span>
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={() => setSecurityModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#14532d] bg-[#eef4ee] border border-[#c5d9c7] rounded-lg hover:bg-[#e2ece3] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verify Mobile/OTP</span>
                  </button>
                )}
              </div>
            </section>

            {/* Hero Split Anchor */}
            <section className="bg-white border border-[#dce2da] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                <div>
                  <div className="text-xs font-medium text-[#526058]">
                    SmartAi Precision Agronomy · {selectedDistrict.name}, {selectedDistrict.country} ·{" "}
                    {langObj.nativeName}
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111915] mt-3 leading-tight">
                    {strings.heroTitle}
                  </h1>
                  <p className="text-sm sm:text-base text-[#44524a] mt-3 max-w-2xl leading-relaxed">
                    {strings.heroSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveSection("scanner")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803d] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{strings.scanLeafNow}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection("assistant")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#111915] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg hover:bg-[#eef1ed] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <MessageSquareText className="w-4 h-4 text-[#15803d]" />
                    <span>{strings.openAssistant}</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 min-h-[240px] lg:min-h-[320px] relative">
                <SmartImage
                  src={HERO_IMAGE}
                  alt="SmartAi terraced agricultural landscape at sunrise"
                  className="w-full h-full lg:h-full object-cover"
                />
              </div>
            </section>

            {/* Live Microclimate & Soil Telemetry */}
            <MicroclimatePanel
              district={selectedDistrict}
              telemetry={telemetry}
              loading={telemetryLoading}
              error={telemetryError}
              onRefresh={() => fetchTelemetry(selectedDistrict.lat, selectedDistrict.lon)}
              strings={strings}
            />

            {/* Quick Workflow Modules Row */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Latest Diagnosis Summary */}
              <div className="bg-white border border-[#dce2da] rounded-xl p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#526058]">
                    <span>Latest Leaf Diagnosis</span>
                    <History className="w-4 h-4 text-[#15803d]" />
                  </div>
                  {latestScan ? (
                    <div className="mt-3 space-y-2">
                      <h3 className="font-display text-lg font-semibold text-[#111915]">
                        {latestScan.cropName}
                      </h3>
                      <p className="text-xs text-[#44524a]">
                        {latestScan.conditionName} ·{" "}
                        <span className="font-mono font-semibold text-[#15803d] tabular-nums">
                          {latestScan.healthPercentage}% healthy
                        </span>
                      </p>
                      <div className="flex items-center gap-3 pt-2">
                        <div className="w-14 h-12 rounded-md overflow-hidden border border-[#dce2da] shrink-0">
                          <SmartImage
                            src={FERTILIZER_IMAGES[latestScan.recommendedFertilizer.category]}
                            alt={latestScan.recommendedFertilizer.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="text-xs">
                          <div className="font-medium text-[#111915]">
                            {latestScan.recommendedFertilizer.name}
                          </div>
                          <div className="text-[#526058]">
                            {latestScan.recommendedFertilizer.dosage}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-[#526058] leading-relaxed">
                      Capture a leaf photo or field video to detect crop name, AI health percentages, and best fertilizer.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSection(latestScan ? "history" : "scanner")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d] hover:underline cursor-pointer"
                >
                  <span>{latestScan ? "View Full History" : "Open Leaf & Video Scanner"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* District & Global Market Snapshot */}
              <div className="bg-white border border-[#dce2da] rounded-xl p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#526058]">
                    <span>Live Crop Market Intelligence</span>
                    <TrendingUp className="w-4 h-4 text-[#15803d]" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#111915] mt-3">
                    {selectedDistrict.name} & Global Markets
                  </h3>
                  <p className="text-xs text-[#44524a] mt-2 leading-relaxed">
                    Compare wholesale mandi rates in {selectedDistrict.currency} alongside global export benchmarks for{" "}
                    {selectedDistrict.majorCrops.join(", ")}.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSection("market")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d] hover:underline cursor-pointer"
                >
                  <span>Check Live Market Prices</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Multilingual Farmer Voice Assistant */}
              <div className="bg-white border border-[#dce2da] rounded-xl p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#526058]">
                    <span>Voice & Chat Agronomy Advisor</span>
                    <MessageSquareText className="w-4 h-4 text-[#15803d]" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#111915] mt-3">
                    Speak in {langObj.nativeName}
                  </h3>
                  <p className="text-xs text-[#44524a] mt-2 leading-relaxed">
                    Converse by voice or text with SmartAi about soil moisture ({telemetry?.soilMoisture ?? "--"}%), spray timing, and crop care.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSection("assistant")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d] hover:underline cursor-pointer"
                >
                  <span>Start Voice Conversation</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>
          </>
        )}

        {activeSection === "scanner" && (
          <LeafVideoScanner
            district={selectedDistrict}
            languageCode={languageCode}
            telemetry={telemetry}
            authToken={authToken}
            guestWorkspaceId={guestWorkspaceId}
            onScanComplete={handleScanComplete}
            strings={strings}
          />
        )}

        {activeSection === "market" && (
          <MarketPricesPanel
            district={selectedDistrict}
            languageCode={languageCode}
            strings={strings}
          />
        )}

        {activeSection === "history" && (
          <HistoryPanel
            scans={scans}
            onDeleteScan={handleDeleteScan}
            onStartNewScan={() => setActiveSection("scanner")}
            strings={strings}
          />
        )}

        {activeSection === "assistant" && (
          <FarmerAssistantPanel
            district={selectedDistrict}
            languageCode={languageCode}
            telemetry={telemetry}
            latestScan={latestScan}
            strings={strings}
          />
        )}
      </main>

      <footer className="border-t border-[#dce2da] bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#526058]">
          <span>SmartAi Agricultural Intelligence · {selectedDistrict.name}</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 text-[#15803d] font-semibold hover:underline cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share App Link (Public)</span>
            </button>
            <span className="text-[#cfd8cd]">·</span>
            <button
              type="button"
              onClick={() => setSecurityModalOpen(true)}
              className="hover:text-[#111915] cursor-pointer"
            >
              {user ? `${user.name} (${user.contactValue})` : "OTP Account Security"}
            </button>
          </div>
        </div>
      </footer>

      <SecurityModal
        isOpen={securityModalOpen}
        onClose={() => setSecurityModalOpen(false)}
        user={user}
        authToken={authToken}
        guestWorkspaceId={guestWorkspaceId}
        currentDistrictId={selectedDistrict.id}
        currentLanguage={languageCode}
        onAuthenticated={handleAuthenticated}
        onProfileUpdated={setUser}
        onSignOut={handleSignOut}
        strings={strings}
      />

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        publicUrl={getPublicShareUrl()}
        districtName={selectedDistrict.name}
      />

      {isEditingName && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#dce2da] rounded-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#15803d]" />
                <h3 className="font-display text-lg font-semibold text-[#111915]">
                  Update Your Name
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingName(false)}
                className="p-1 text-[#526058] hover:text-[#111915] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveName} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#526058] mb-1">
                  Farmer / User Name
                </label>
                <input
                  type="text"
                  value={tempNameInput}
                  onChange={(e) => setTempNameInput(e.target.value)}
                  required
                  placeholder="e.g. Rajesh Gowda"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  className="px-3.5 py-2 text-xs font-medium text-[#526058] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#15803d] rounded-lg hover:bg-[#166534] cursor-pointer"
                >
                  Save Name
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
