import { ArrowDownRight, ArrowUpRight, ExternalLink, Minus, RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { getLanguageOption, TranslationStrings } from "../data/i18n";
import { DistrictOption, MarketPricesResponse } from "../types";

interface MarketPricesPanelProps {
  district: DistrictOption;
  languageCode: string;
  strings: TranslationStrings;
}

export function MarketPricesPanel({
  district,
  languageCode,
  strings,
}: MarketPricesPanelProps) {
  const [data, setData] = useState<MarketPricesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropFilter, setCropFilter] = useState("");
  const [submittedFilter, setSubmittedFilter] = useState("");

  const loadPrices = useCallback(async (cropQuery?: string) => {
    setLoading(true);
    setError(null);
    const lang = getLanguageOption(languageCode);
    try {
      const res = await fetch("/api/market-prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          districtName: district.name,
          country: district.country,
          currency: district.currency,
          languageName: lang.name,
          cropFilter: cropQuery,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not load live crop prices.");
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch live prices.");
    } finally {
      setLoading(false);
    }
  }, [district.name, district.country, district.currency, languageCode]);

  useEffect(() => {
    loadPrices(submittedFilter);
  }, [loadPrices, submittedFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedFilter(cropFilter.trim());
  };

  const filteredRows = (data?.prices || []).filter((row) => {
    if (!cropFilter.trim()) return true;
    const q = cropFilter.toLowerCase();
    return (
      row.crop.toLowerCase().includes(q) ||
      row.variety.toLowerCase().includes(q) ||
      row.marketCenter.toLowerCase().includes(q)
    );
  });

  return (
    <section className="bg-white border border-[#dce2da] rounded-xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#eef1ed]">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111915]">
            {strings.marketPricesTitle}
          </h2>
          <p className="text-xs text-[#526058] mt-1">
            {district.name}, {district.country} ({district.currency}) · Global Export Spot (USD)
            {data?.updatedAt ? (
              <>
                {" · Updated "}
                <span className="font-mono tabular-nums">
                  {new Date(data.updatedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </>
            ) : null}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadPrices(submittedFilter)}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#15803d] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Fetching Live Rates..." : strings.refreshPrices}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <form onSubmit={handleSearch} className="mt-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-[#526058] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            placeholder={strings.searchCrop}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#fafbf9] border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 text-xs font-medium text-[#111915] bg-[#eef1ed] border border-[#cfd8cd] rounded-lg hover:bg-[#e2e7e0] cursor-pointer whitespace-nowrap"
        >
          Search Global Market
        </button>
      </form>

      {data?.summary && (
        <div className="mt-4 text-xs text-[#44524a] bg-[#f7f8f6] border border-[#eef1ed] rounded-lg p-3 leading-relaxed">
          <p>{data.summary}</p>
          {data.upstreamNotice && (
            <p className="mt-1 text-[11px] text-[#526058]">{data.upstreamNotice}</p>
          )}
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-xs text-[#991b1b] flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadPrices(submittedFilter)}
            className="underline font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* High-density Table */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#dce2da] text-xs font-medium text-[#526058]">
              <th className="py-3 pr-4">Crop & Variety</th>
              <th className="py-3 px-4">Market Hub</th>
              <th className="py-3 px-4 text-right">{strings.districtPrice}</th>
              <th className="py-3 px-4 text-right">{strings.globalBenchmark}</th>
              <th className="py-3 px-4 text-right">{strings.change24h}</th>
              <th className="py-3 pl-4">Demand</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef1ed] text-sm">
            {loading && !data ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="h-11 animate-pulse">
                  <td className="py-3 pr-4"><div className="h-4 w-32 bg-[#eef1ed] rounded" /></td>
                  <td className="py-3 px-4"><div className="h-4 w-28 bg-[#eef1ed] rounded" /></td>
                  <td className="py-3 px-4"><div className="h-4 w-20 bg-[#eef1ed] rounded ml-auto" /></td>
                  <td className="py-3 px-4"><div className="h-4 w-20 bg-[#eef1ed] rounded ml-auto" /></td>
                  <td className="py-3 px-4"><div className="h-4 w-14 bg-[#eef1ed] rounded ml-auto" /></td>
                  <td className="py-3 pl-4"><div className="h-4 w-24 bg-[#eef1ed] rounded" /></td>
                </tr>
              ))
            ) : filteredRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-[#526058]">
                  No crop prices matched your filter. Clear filter or click Refresh Live Prices.
                </td>
              </tr>
            ) : (
              filteredRows.map((row, idx) => {
                const isUp = row.trend === "up" || row.changePercent > 0;
                const isDown = row.trend === "down" || row.changePercent < 0;
                return (
                  <tr key={`${row.crop}-${idx}`} className="hover:bg-[#fafbf9] transition-colors">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-[#111915]">{row.crop}</div>
                      <div className="text-xs text-[#526058]">
                        {row.variety} · {row.unit}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#44524a]">
                      {row.marketCenter}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#111915] tabular-nums whitespace-nowrap">
                      {row.districtPrice}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#44524a] tabular-nums whitespace-nowrap">
                      {row.globalPrice}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          isUp
                            ? "text-[#15803d]"
                            : isDown
                              ? "text-[#b91c1c]"
                              : "text-[#526058]"
                        }`}
                      >
                        {isUp ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : isDown ? (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                        {row.changePercent > 0 ? `+${row.changePercent}%` : `${row.changePercent}%`}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-xs text-[#44524a]">
                      {row.demandOutlook}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Live Search Grounding Sources */}
      {data?.sources && data.sources.length > 0 && (
        <div className="mt-5 pt-4 border-t border-[#eef1ed]">
          <div className="text-xs font-medium text-[#526058] mb-2">
            Verified Market Data Sources
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {data.sources.map((src, i) => (
              <a
                key={i}
                href={src.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[#15803d] hover:underline"
              >
                <span className="truncate max-w-[220px]">{src.title}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
