import { Compass, Droplets, RefreshCw, Sprout, Thermometer, Wind } from "lucide-react";
import { TranslationStrings } from "../data/i18n";
import { DistrictOption, TelemetryData } from "../types";

interface MicroclimatePanelProps {
  district: DistrictOption;
  telemetry: TelemetryData | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  strings: TranslationStrings;
}

export function MicroclimatePanel({
  district,
  telemetry,
  loading,
  error,
  onRefresh,
  strings,
}: MicroclimatePanelProps) {
  const windAlert =
    telemetry && telemetry.windSpeed > 18
      ? "High wind — avoid foliar spraying to prevent drift"
      : telemetry && telemetry.humidity > 82
        ? "Elevated humidity — monitor leaves closely for fungal blight"
        : "Favorable conditions for morning irrigation and foliar care";

  return (
    <section className="bg-white border border-[#dce2da] rounded-xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#eef1ed]">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111915]">
            {strings.liveFieldTelemetry}
          </h2>
          <p className="text-xs text-[#526058] mt-1">
            {district.name}, {district.region}
            {telemetry?.observedAt ? (
              <>
                {" · "}
                <span className="font-mono tabular-nums">
                  {new Date(telemetry.observedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </>
            ) : null}
            {" · "}
            <span>{windAlert}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#111915] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg hover:bg-[#eef1ed] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Syncing..." : "Sync Sensors"}</span>
        </button>
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-xs text-[#991b1b] flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="underline font-medium whitespace-nowrap cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Clean 4-column metric strip separated by subtle hairlines */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#eef1ed] mt-5">
        {/* Humidity */}
        <div className="py-3 lg:pr-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#526058]">
            <Droplets className="w-4 h-4 text-[#15803d]" />
            <span>{strings.humidity}</span>
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#111915] tabular-nums">
            {telemetry ? `${telemetry.humidity}%` : loading ? "--%" : "N/A"}
          </div>
          <div className="mt-2 h-1.5 w-full bg-[#eef1ed] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#15803d] transition-all duration-300"
              style={{ width: `${telemetry?.humidity ?? 0}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#526058]">
            {strings.temperature}:{" "}
            <span className="font-mono tabular-nums text-[#111915]">
              {telemetry ? `${telemetry.temperature}°C` : "--"}
            </span>
          </p>
        </div>

        {/* Soil Moisture */}
        <div className="py-3 lg:px-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#526058]">
            <Sprout className="w-4 h-4 text-[#15803d]" />
            <span>{strings.soilMoisture}</span>
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#111915] tabular-nums">
            {telemetry ? `${telemetry.soilMoisture}%` : loading ? "--%" : "N/A"}
          </div>
          <div className="mt-2 h-1.5 w-full bg-[#eef1ed] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0f766e] transition-all duration-300"
              style={{ width: `${telemetry?.soilMoisture ?? 0}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#526058]">
            {strings.soilTemp}:{" "}
            <span className="font-mono tabular-nums text-[#111915]">
              {telemetry ? `${telemetry.soilTemperature}°C` : "--"}
            </span>
            {telemetry ? ` · ${telemetry.soilMoistureRaw} m³/m³` : ""}
          </p>
        </div>

        {/* Wind Direction Compass */}
        <div className="py-3 lg:px-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#526058]">
            <Compass className="w-4 h-4 text-[#15803d]" />
            <span>{strings.windDirection}</span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-full border border-[#cfd8cd] bg-[#f7f8f6] flex items-center justify-center shrink-0">
              <div
                className="w-0.5 h-4 bg-[#15803d] origin-bottom rounded-full transition-transform duration-300"
                style={{
                  transform: `translateY(-4px) rotate(${telemetry?.windDirectionDeg ?? 0}deg)`,
                }}
              />
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-[#111915] tabular-nums">
                {telemetry ? `${telemetry.windDirectionCompass}` : "--"}
              </div>
              <div className="font-mono text-xs text-[#526058] tabular-nums">
                {telemetry ? `${telemetry.windDirectionDeg}° bearing` : "Awaiting vector"}
              </div>
            </div>
          </div>
        </div>

        {/* Wind Flow Speed */}
        <div className="py-3 lg:pl-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#526058]">
            <Wind className="w-4 h-4 text-[#15803d]" />
            <span>{strings.windFlow}</span>
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#111915] tabular-nums">
            {telemetry ? `${telemetry.windSpeed} km/h` : loading ? "--" : "N/A"}
          </div>
          <p className="mt-2 text-xs text-[#526058] flex items-center gap-1.5">
            <Thermometer className="w-3.5 h-3.5 text-[#526058]" />
            <span>
              Rain:{" "}
              <span className="font-mono tabular-nums text-[#111915]">
                {telemetry ? `${telemetry.precipitation} mm` : "--"}
              </span>
            </span>
          </p>
          <p className="mt-1 text-xs text-[#526058]">
            {telemetry && telemetry.windSpeed <= 15
              ? "Spray drift risk: Low"
              : "Spray drift risk: Moderate/High"}
          </p>
        </div>
      </div>

      {/* 12-hour microclimate trajectory */}
      {telemetry && telemetry.hourly.length > 0 && (
        <div className="mt-6 pt-5 border-t border-[#eef1ed]">
          <div className="flex items-center justify-between text-xs text-[#526058] mb-3">
            <span className="font-medium text-[#111915]">
              Next 12-Hour Humidity & Soil Moisture Trajectory
            </span>
            <span>Humidity (emerald) · Soil Moisture (teal)</span>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-20">
            {telemetry.hourly.map((pt) => {
              const hr = new Date(pt.time).toLocaleTimeString([], {
                hour: "2-digit",
                hour12: false,
              });
              return (
                <div key={pt.time} className="flex flex-col items-center gap-1 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-0.5 h-14">
                    <div
                      title={`Humidity ${pt.humidity}%`}
                      className="w-2 bg-[#15803d]/80 rounded-t-sm"
                      style={{ height: `${Math.max(10, pt.humidity * 0.54)}px` }}
                    />
                    <div
                      title={`Soil Moisture ${pt.soilMoisture}%`}
                      className="w-2 bg-[#0f766e]/70 rounded-t-sm"
                      style={{ height: `${Math.max(10, pt.soilMoisture * 0.54)}px` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[#526058] tabular-nums">
                    {hr}h
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
