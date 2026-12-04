import { Globe, LocateFixed, MapPin, Search, Share2 } from "lucide-react";
import { useState } from "react";
import { DISTRICTS } from "../data/districts";
import { LANGUAGES, TranslationStrings } from "../data/i18n";
import { DistrictOption } from "../types";

interface WorkspaceToolbarProps {
  languageCode: string;
  onChangeLanguage: (code: string) => void;
  selectedDistrict: DistrictOption;
  onChangeDistrict: (district: DistrictOption) => void;
  onUseGps: () => void;
  gpsLoading: boolean;
  onShareLink: () => void;
  strings: TranslationStrings;
}

export function WorkspaceToolbar({
  languageCode,
  onChangeLanguage,
  selectedDistrict,
  onChangeDistrict,
  onUseGps,
  gpsLoading,
  onShareLink,
  strings,
}: WorkspaceToolbarProps) {
  const [customSearch, setCustomSearch] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);

  const handleApplyCustomDistrict = (e: React.FormEvent) => {
    e.preventDefault();
    const q = customSearch.trim();
    if (!q) return;
    const match = DISTRICTS.find(
      (d) =>
        d.name.toLowerCase().includes(q.toLowerCase()) ||
        d.region.toLowerCase().includes(q.toLowerCase()) ||
        d.country.toLowerCase().includes(q.toLowerCase())
    );
    if (match) {
      onChangeDistrict(match);
    } else {
      onChangeDistrict({
        id: q.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: q,
        region: "Custom Region",
        country: selectedDistrict.country,
        currency: selectedDistrict.currency,
        lat: selectedDistrict.lat,
        lon: selectedDistrict.lon,
        majorCrops: ["Rice", "Wheat", "Tomato", "Maize"],
      });
    }
    setCustomSearch("");
    setShowCustomInput(false);
  };

  return (
    <section
      aria-label="Language and district selector"
      className="w-full bg-[#eef1ed] border-b border-[#dce2da]"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#44524a]">
          <span className="font-medium text-[#111915]">
            {selectedDistrict.name}, {selectedDistrict.region}
          </span>
          <span aria-hidden="true">·</span>
          <span>{selectedDistrict.country}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {selectedDistrict.lat.toFixed(2)}°, {selectedDistrict.lon.toFixed(2)}°
          </span>
          <span aria-hidden="true">·</span>
          <span>{selectedDistrict.majorCrops.slice(0, 3).join(", ")}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Language Selector */}
          <label className="inline-flex items-center gap-2 bg-white border border-[#cfd8cd] rounded-lg px-3 py-1.5 text-sm">
            <Globe className="w-4 h-4 text-[#15803d] shrink-0" />
            <span className="text-xs font-medium text-[#526058] whitespace-nowrap">
              {strings.selectLanguage}:
            </span>
            <select
              aria-label={strings.selectLanguage}
              value={languageCode}
              onChange={(e) => onChangeLanguage(e.target.value)}
              className="bg-transparent text-sm font-medium text-[#111915] focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>
          </label>

          {/* District Selector */}
          <label className="inline-flex items-center gap-2 bg-white border border-[#cfd8cd] rounded-lg px-3 py-1.5 text-sm">
            <MapPin className="w-4 h-4 text-[#15803d] shrink-0" />
            <span className="text-xs font-medium text-[#526058] whitespace-nowrap">
              {strings.selectDistrict}:
            </span>
            <select
              aria-label={strings.selectDistrict}
              value={
                DISTRICTS.some((d) => d.id === selectedDistrict.id)
                  ? selectedDistrict.id
                  : "custom"
              }
              onChange={(e) => {
                const found = DISTRICTS.find((d) => d.id === e.target.value);
                if (found) onChangeDistrict(found);
              }}
              className="bg-transparent text-sm font-medium text-[#111915] focus:outline-none cursor-pointer max-w-[200px]"
            >
              {DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.region})
                </option>
              ))}
              {!DISTRICTS.some((d) => d.id === selectedDistrict.id) && (
                <option value="custom">{selectedDistrict.name}</option>
              )}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setShowCustomInput((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111915] bg-white border border-[#cfd8cd] rounded-lg hover:bg-[#fafbf9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#4b5951]" />
            <span>Other District</span>
          </button>

          <button
            type="button"
            onClick={onUseGps}
            disabled={gpsLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#14532d] bg-[#e2ece3] border border-[#c5d9c7] rounded-lg hover:bg-[#d5e4d6] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{gpsLoading ? "Locating..." : strings.useMyGps}</span>
          </button>

          <button
            type="button"
            onClick={onShareLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111915] bg-white border border-[#cfd8cd] rounded-lg hover:bg-[#fafbf9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#15803d]" />
            <span>Share App</span>
          </button>
        </div>
      </div>

      {showCustomInput && (
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pb-3">
          <form onSubmit={handleApplyCustomDistrict} className="flex items-center gap-2 max-w-md ml-auto">
            <input
              type="text"
              value={customSearch}
              onChange={(e) => setCustomSearch(e.target.value)}
              placeholder="Enter any district, city, or region name..."
              className="flex-1 bg-white border border-[#cfd8cd] rounded-lg px-3 py-1.5 text-sm text-[#111915] focus:outline-none focus:border-[#15803d]"
            />
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium bg-[#15803d] text-white rounded-lg hover:bg-[#166534] whitespace-nowrap cursor-pointer"
            >
              Set District
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
