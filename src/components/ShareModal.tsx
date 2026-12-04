import {
  Check,
  Copy,
  ExternalLink,
  Globe2,
  Share2,
  Smartphone,
  X,
} from "lucide-react";
import { useState } from "react";

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicUrl: string;
  districtName: string;
}

export function ShareModal({
  isOpen,
  onClose,
  publicUrl,
  districtName,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(publicUrl);
      } else {
        const input = document.getElementById("public-share-url-input") as HTMLInputElement;
        if (input) {
          input.select();
          document.execCommand("copy");
        }
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "SmartAi — Agricultural Intelligence",
          text: `Use SmartAi for AI crop leaf & video analysis, microclimate sensors, and market rates in ${districtName}:`,
          url: publicUrl,
        });
      } catch {
        // User dismissed
      }
    } else {
      handleCopy();
    }
  };

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `Check out SmartAi agricultural intelligence app for crop disease diagnostics and live market prices: ${publicUrl}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="bg-white border border-[#dce2da] rounded-xl w-full max-w-lg overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#eef1ed]">
          <div className="flex items-center gap-2.5">
            <Globe2 className="w-5 h-5 text-[#15803d]" />
            <h2 id="share-modal-title" className="font-display text-lg font-semibold text-[#111915]">
              Public Link for Everyone
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 text-[#526058] hover:text-[#111915] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-3.5 rounded-lg bg-[#f3f7f3] border border-[#c5d9c7] text-xs text-[#14532d] leading-relaxed">
            <p className="font-semibold text-sm">Open & Use Without Login</p>
            <p className="mt-1">
              Anyone with this link can open SmartAi on their phone, tablet, or computer. Real camera leaf scanning, video diagnostics, weather sensors, live crop prices, and the farmer voice assistant are 100% accessible to every visitor.
            </p>
          </div>

          <div>
            <label
              htmlFor="public-share-url-input"
              className="block text-xs font-medium text-[#44524a] mb-1.5"
            >
              Public Share URL
            </label>
            <div className="flex items-center gap-2">
              <input
                id="public-share-url-input"
                type="text"
                readOnly
                value={publicUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 px-3 py-2 text-xs sm:text-sm font-mono text-[#111915] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d] select-all"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  copied
                    ? "bg-[#14532d] text-white"
                    : "bg-[#15803d] text-white hover:bg-[#166534]"
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "Copied!" : "Copy Link"}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[#111915] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg hover:bg-[#eef1ed] transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#15803d]" />
              <span>Share on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[#111915] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg hover:bg-[#eef1ed] transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#15803d]" />
              <span>Share on Mobile Device</span>
            </button>
          </div>

          <div className="pt-2 border-t border-[#eef1ed] flex items-center justify-between text-xs text-[#526058]">
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#15803d] font-medium hover:underline"
            >
              <span>Test Public View in New Window</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-[#526058] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg hover:bg-[#eef1ed] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
