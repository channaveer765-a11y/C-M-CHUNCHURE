import { Calendar, Eye, Trash2 } from "lucide-react";
import { useState } from "react";
import { FERTILIZER_IMAGES } from "../data/districts";
import { TranslationStrings } from "../data/i18n";
import { ScanRecord } from "../types";
import { SmartImage } from "./SmartImage";

interface HistoryPanelProps {
  scans: ScanRecord[];
  onDeleteScan: (id: string) => void;
  onStartNewScan: () => void;
  strings: TranslationStrings;
}

export function HistoryPanel({
  scans,
  onDeleteScan,
  onStartNewScan,
  strings,
}: HistoryPanelProps) {
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(scans[0] || null);
  const [filterType, setFilterType] = useState<"all" | "photo" | "video">("all");

  const filteredScans = scans.filter((s) => {
    if (filterType === "all") return true;
    if (filterType === "photo") return s.mediaType === "photo" || s.mediaType === "sample";
    return s.mediaType === "video";
  });

  const activeScan =
    selectedScan && filteredScans.some((s) => s.id === selectedScan.id)
      ? selectedScan
      : filteredScans[0] || null;

  return (
    <section className="bg-white border border-[#dce2da] rounded-xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#eef1ed]">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111915]">
            {strings.historyTitle}
          </h2>
          <p className="text-xs text-[#526058] mt-1">
            <span className="font-mono tabular-nums">{scans.length}</span> stored records · Photo & Video leaf diagnoses
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#eef1ed] rounded-lg">
          {(["all", "photo", "video"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterType(mode)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                filterType === mode
                  ? "bg-white text-[#111915] shadow-xs"
                  : "text-[#526058] hover:text-[#111915]"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {filteredScans.length === 0 ? (
        <div className="py-12 text-center max-w-md mx-auto">
          <Calendar className="w-10 h-10 text-[#526058] mx-auto mb-3 opacity-60" />
          <p className="text-sm text-[#526058]">{strings.noHistory}</p>
          <button
            type="button"
            onClick={onStartNewScan}
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#15803d] rounded-lg hover:bg-[#166534] cursor-pointer"
          >
            {strings.scanLeafNow}
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Stored Records List */}
          <div className="lg:col-span-5 divide-y divide-[#eef1ed] border border-[#eef1ed] rounded-lg overflow-hidden">
            {filteredScans.map((scan) => {
              const isSelected = activeScan?.id === scan.id;
              return (
                <div
                  key={scan.id}
                  className={`p-3.5 flex items-center gap-3 cursor-pointer transition-colors ${
                    isSelected ? "bg-[#eef4ee]" : "bg-white hover:bg-[#fafbf9]"
                  }`}
                  onClick={() => setSelectedScan(scan)}
                >
                  <div className="w-14 h-14 rounded-md overflow-hidden border border-[#dce2da] shrink-0">
                    <SmartImage
                      src={scan.thumbnailDataUrl}
                      alt={scan.cropName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-[#111915] truncate">
                        {scan.cropName}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#15803d] tabular-nums">
                        {scan.healthPercentage}%
                      </span>
                    </div>
                    <p className="text-xs text-[#526058] truncate mt-0.5">
                      {scan.conditionName}
                    </p>
                    <p className="text-[11px] text-[#526058] mt-1 font-mono tabular-nums">
                      {scan.districtName} · {new Date(scan.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedScan(scan);
                      }}
                      aria-label="Inspect scan"
                      className="p-1.5 text-[#526058] hover:text-[#111915] cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteScan(scan.id);
                      }}
                      aria-label="Delete scan"
                      className="p-1.5 text-[#526058] hover:text-[#b91c1c] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Record Detail */}
          {activeScan && (
            <div className="lg:col-span-7 border border-[#dce2da] rounded-xl p-5 bg-[#fafbf9] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs text-[#526058]">
                    {activeScan.districtName} ·{" "}
                    <span className="font-mono tabular-nums">
                      {new Date(activeScan.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#111915] mt-1">
                    {activeScan.cropName} — {activeScan.conditionName}
                  </h3>
                </div>
                <div className="font-mono text-sm font-semibold text-[#15803d] tabular-nums">
                  {activeScan.healthPercentage}% Healthy · {activeScan.affectedPercentage}% Affected
                </div>
              </div>

              <p className="text-xs text-[#44524a] leading-relaxed">
                {activeScan.visualSymptoms}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 bg-white border border-[#dce2da] rounded-lg overflow-hidden">
                <div className="sm:col-span-4 aspect-[4/3] sm:aspect-auto">
                  <SmartImage
                    src={FERTILIZER_IMAGES[activeScan.recommendedFertilizer.category]}
                    alt={activeScan.recommendedFertilizer.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="sm:col-span-8 p-3.5">
                  <div className="text-xs font-medium text-[#15803d]">
                    Fertilizer Match · NPK {activeScan.recommendedFertilizer.npkRatio}
                  </div>
                  <div className="font-semibold text-sm text-[#111915] mt-0.5">
                    {activeScan.recommendedFertilizer.name}
                  </div>
                  <div className="text-xs text-[#526058] mt-1">
                    Dosage: {activeScan.recommendedFertilizer.dosage} ·{" "}
                    {activeScan.recommendedFertilizer.applicationTiming}
                  </div>
                </div>
              </div>

              <ul className="space-y-1.5 text-xs text-[#2a3830]">
                {activeScan.treatmentSteps.map((step, i) => (
                  <li key={i}>
                    <span className="font-mono font-semibold text-[#15803d] mr-2">
                      0{i + 1}.
                    </span>
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
