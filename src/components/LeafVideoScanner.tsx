import {
  Camera,
  CheckCircle2,
  FlaskConical,
  ImagePlus,
  Loader2,
  Sparkles,
  Square,
  Upload,
  Video,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FERTILIZER_IMAGES, SAMPLE_LEAF_IMAGE } from "../data/districts";
import { getLanguageOption, TranslationStrings } from "../data/i18n";
import { DistrictOption, ScanRecord, TelemetryData } from "../types";
import { SmartImage } from "./SmartImage";

interface LeafVideoScannerProps {
  district: DistrictOption;
  languageCode: string;
  telemetry: TelemetryData | null;
  authToken: string | null;
  guestWorkspaceId: string;
  onScanComplete: (scan: ScanRecord) => void;
  strings: TranslationStrings;
}

type CaptureTab = "camera" | "video" | "gallery";

export function LeafVideoScanner({
  district,
  languageCode,
  telemetry,
  authToken,
  guestWorkspaceId,
  onScanComplete,
  strings,
}: LeafVideoScannerProps) {
  const [tab, setTab] = useState<CaptureTab>("camera");
  const [cameraActive, setCameraActive] = useState(false);
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [preparedFrames, setPreparedFrames] = useState<Array<{ mimeType: string; data: string }>>([]);
  const [preparedMediaType, setPreparedMediaType] = useState<"photo" | "video" | "sample">("photo");
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<ScanRecord | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setRecordingVideo(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API is not available in this browser. Please use Gallery Upload or Test Sample Leaf.");
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera access denied or unavailable (${err.message}). You can still upload a photo/video from gallery or test the sample leaf.`
          : "Unable to start camera."
      );
    }
  };

  const snapPhotoFromCamera = () => {
    const videoEl = videoRef.current;
    if (!videoEl || videoEl.videoWidth === 0) return;
    const canvas = document.createElement("canvas");
    const maxW = 960;
    const scale = Math.min(1, maxW / videoEl.videoWidth);
    canvas.width = Math.round(videoEl.videoWidth * scale);
    canvas.height = Math.round(videoEl.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const base64 = dataUrl.split(",")[1];
    setPreviewUrl(dataUrl);
    setPreparedFrames([{ mimeType: "image/jpeg", data: base64 }]);
    setPreparedMediaType("photo");
    setAnalyzeError(null);
    stopCamera();
  };

  const extractFramesFromVideoBlob = async (blob: Blob) => {
    const objectUrl = URL.createObjectURL(blob);
    const tempVideo = document.createElement("video");
    tempVideo.muted = true;
    tempVideo.playsInline = true;
    tempVideo.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("Timed out loading video metadata.")), 4000);
      tempVideo.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      tempVideo.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error("Could not decode video file."));
      };
    });

    const duration = Number.isFinite(tempVideo.duration) && tempVideo.duration > 0 ? tempVideo.duration : 3;
    const frameCount = 4;
    const frames: Array<{ mimeType: string; data: string }> = [];
    let thumbUrl = "";

    const canvas = document.createElement("canvas");
    const maxW = 720;
    const vw = tempVideo.videoWidth || 640;
    const vh = tempVideo.videoHeight || 480;
    const scale = Math.min(1, maxW / vw);
    canvas.width = Math.round(vw * scale);
    canvas.height = Math.round(vh * scale);
    const ctx = canvas.getContext("2d");

    for (let i = 0; i < frameCount; i++) {
      const targetTime = Math.min(duration - 0.05, Math.max(0.05, ((i + 0.5) / frameCount) * duration));
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => resolve(), 1500);
        tempVideo.onseeked = () => {
          window.clearTimeout(timer);
          resolve();
        };
        tempVideo.currentTime = targetTime;
      });
      if (ctx) {
        ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        if (i === 0) thumbUrl = dataUrl;
        frames.push({ mimeType: "image/jpeg", data: dataUrl.split(",")[1] });
      }
    }

    URL.revokeObjectURL(objectUrl);
    if (frames.length === 0) {
      throw new Error("Could not capture frames from video.");
    }
    setPreviewUrl(thumbUrl);
    setPreparedFrames(frames);
    setPreparedMediaType("video");
  };

  const startVideoRecording = async () => {
    setCameraError(null);
    if (!streamRef.current) {
      await startCamera();
    }
    if (!streamRef.current) return;

    try {
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(streamRef.current);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || "video/webm" });
        if (blob.size > 0) {
          try {
            await extractFramesFromVideoBlob(blob);
          } catch (err) {
            setAnalyzeError(err instanceof Error ? err.message : "Video frame extraction failed.");
          }
        }
      };

      recorder.start(250);
      setRecordingVideo(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 7) {
            stopVideoRecording();
            return 8;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : "Video recording unsupported on this device.");
    }
  };

  const stopVideoRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecordingVideo(false);
    stopCamera();
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAnalyzeError(null);

    if (file.type.startsWith("video/")) {
      try {
        await extractFramesFromVideoBlob(file);
      } catch (err) {
        setAnalyzeError(err instanceof Error ? err.message : "Could not process uploaded video.");
      }
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setAnalyzeError("Could not read the selected image file.");
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        setAnalyzeError("Unsupported image format. Please choose a JPEG, PNG, or WebP leaf photo.");
      };
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxW = 960;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setPreviewUrl(dataUrl);
        setPreparedFrames([{ mimeType: "image/jpeg", data: dataUrl.split(",")[1] }]);
        setPreparedMediaType("photo");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSampleLeaf = async () => {
    setAnalyzeError(null);
    stopCamera();
    try {
      const resp = await fetch(SAMPLE_LEAF_IMAGE);
      const blob = await resp.blob();
      const dataUrl = await new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.readAsDataURL(blob);
      });
      setPreviewUrl(dataUrl);
      setPreparedFrames([{ mimeType: "image/jpeg", data: dataUrl.split(",")[1] }]);
      setPreparedMediaType("sample");
    } catch {
      setAnalyzeError("Could not load sample leaf asset.");
    }
  };

  const runAiAnalysis = async () => {
    if (preparedFrames.length === 0) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    const langObj = getLanguageOption(languageCode);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "x-workspace-id": guestWorkspaceId,
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch("/api/analyze-crop", {
        method: "POST",
        headers,
        body: JSON.stringify({
          images: preparedFrames,
          mediaType: preparedMediaType,
          languageCode,
          languageName: langObj.name,
          districtId: district.id,
          districtName: district.name,
          thumbnailDataUrl: previewUrl,
          telemetry: telemetry
            ? {
                humidity: telemetry.humidity,
                soilMoisture: telemetry.soilMoisture,
                windSpeed: telemetry.windSpeed,
                windDirection: telemetry.windDirectionCompass,
                temperature: telemetry.temperature,
              }
            : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed.");
      }
      setLatestResult(data.scan);
      onScanComplete(data.scan);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Could not analyze crop media.");
    } finally {
      setAnalyzing(false);
    }
  };

  const severityBadgeText: Record<string, { label: string; cls: string }> = {
    healthy: { label: "Healthy Condition", cls: "text-[#15803d]" },
    mild: { label: "Mild Stress Detected", cls: "text-[#b45309]" },
    moderate: { label: "Moderate Disease Risk", cls: "text-[#c2410c]" },
    severe: { label: "Severe Action Required", cls: "text-[#b91c1c]" },
  };

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Capture / Upload Panel */}
        <div className="lg:col-span-5 bg-white border border-[#dce2da] rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#eef1ed]">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#111915]">
                {strings.navScanner}
              </h2>
              <p className="text-xs text-[#526058] mt-0.5">
                Auto-detects crop species · AI % leaf analysis · Video frames
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadSampleLeaf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#14532d] bg-[#eef4ee] border border-[#c5d9c7] rounded-lg hover:bg-[#e2ece3] cursor-pointer whitespace-nowrap"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{strings.sampleLeafTest}</span>
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#eef1ed] rounded-lg mt-4">
            <button
              type="button"
              onClick={() => {
                setTab("camera");
                setCameraError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === "camera" ? "bg-white text-[#111915] shadow-xs" : "text-[#526058]"
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="truncate">{strings.cameraCapture}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("video");
                setCameraError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === "video" ? "bg-white text-[#111915] shadow-xs" : "text-[#526058]"
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span className="truncate">{strings.videoCapture}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setTab("gallery");
                setCameraError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === "gallery" ? "bg-white text-[#111915] shadow-xs" : "text-[#526058]"
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span className="truncate">{strings.galleryUpload}</span>
            </button>
          </div>

          {/* Viewport */}
          <div className="mt-4 relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#111915] border border-[#dce2da] flex items-center justify-center">
            {cameraActive ? (
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            ) : previewUrl ? (
              <SmartImage
                src={previewUrl}
                alt="Captured crop leaf preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center px-6 text-[#d1dbd3]">
                {tab === "video" ? (
                  <Video className="w-10 h-10 mx-auto mb-2 opacity-75" />
                ) : tab === "gallery" ? (
                  <Upload className="w-10 h-10 mx-auto mb-2 opacity-75" />
                ) : (
                  <Camera className="w-10 h-10 mx-auto mb-2 opacity-75" />
                )}
                <p className="text-xs leading-relaxed">
                  {tab === "gallery"
                    ? "Choose a leaf photo or field inspection video from your device gallery."
                    : tab === "video"
                      ? "Start camera to record an 8-second crop sweep video or upload a video clip."
                      : "Start real camera capture to scan any crop leaf live."}
                </p>
              </div>
            )}

            {recordingVideo && (
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#b91c1c] text-white text-xs font-mono tabular-nums">
                REC 00:0{recordingSeconds} / 00:08
              </div>
            )}
          </div>

          {cameraError && (
            <p className="mt-3 text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg p-2.5">
              {cameraError}
            </p>
          )}

          {/* Action Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {tab === "camera" && (
              <>
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#111915] text-white rounded-lg hover:bg-[#223029] cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Open Camera</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={snapPhotoFromCamera}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#15803d] text-white rounded-lg hover:bg-[#166534] cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Capture Leaf</span>
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-4 py-2.5 text-sm font-medium text-[#44524a] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg cursor-pointer"
                    >
                      Stop
                    </button>
                  </>
                )}
              </>
            )}

            {tab === "video" && (
              <>
                {!recordingVideo ? (
                  <button
                    type="button"
                    onClick={startVideoRecording}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#111915] text-white rounded-lg hover:bg-[#223029] cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    <span>Record Crop Video</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopVideoRecording}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#b91c1c] text-white rounded-lg hover:bg-[#991b1b] cursor-pointer"
                  >
                    <Square className="w-4 h-4" />
                    <span>Stop & Extract Frames</span>
                  </button>
                )}

                <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#111915] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg hover:bg-[#eef1ed] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>Video File</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </>
            )}

            {tab === "gallery" && (
              <label className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#111915] text-white rounded-lg hover:bg-[#223029] cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>Select Photo or Video from Gallery</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleGalleryUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {preparedFrames.length > 0 && (
            <div className="mt-4 pt-4 border-t border-[#eef1ed] space-y-3">
              <div className="flex items-center justify-between text-xs text-[#526058]">
                <span>
                  Ready:{" "}
                  <strong className="text-[#111915]">
                    {preparedMediaType === "video"
                      ? `${preparedFrames.length} extracted video frames`
                      : "1 leaf image"}
                  </strong>
                </span>
                <span className="font-mono">{district.name}</span>
              </div>

              <button
                type="button"
                onClick={runAiAnalysis}
                disabled={analyzing}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#15803d] text-white rounded-lg hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{strings.analyzingCrop}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{strings.analyzeNow}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {analyzeError && (
            <div className="mt-3 p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-xs text-[#991b1b]">
              {analyzeError}
            </div>
          )}
        </div>

        {/* AI Diagnostic Output & Fertilizer Recommendation */}
        <div className="lg:col-span-7 bg-white border border-[#dce2da] rounded-xl p-6">
          {!latestResult ? (
            <div className="py-12 text-center max-w-md mx-auto">
              <FlaskConical className="w-10 h-10 text-[#15803d] mx-auto mb-3 opacity-80" />
              <h3 className="font-display text-lg font-semibold text-[#111915]">
                AI Leaf & Video Diagnostic Report
              </h3>
              <p className="text-sm text-[#526058] mt-2 leading-relaxed">
                Capture a leaf photo, record a field video, upload from your gallery, or click{" "}
                <strong>{strings.sampleLeafTest}</strong> to inspect automatic crop identification, AI health percentages, treatment steps, and best fertilizer with product photo.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {latestResult.upstreamNotice && (
                <div className="p-3 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] text-xs text-[#166534] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#15803d] shrink-0" />
                  <span>{latestResult.upstreamNotice}</span>
                </div>
              )}

              {/* Top Diagnostic Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#eef1ed]">
                <div>
                  <div className="text-xs text-[#526058]">
                    {strings.detectedCrop} ·{" "}
                    <span className="italic">{latestResult.cropScientificName}</span> ·{" "}
                    <span className="font-mono uppercase">{latestResult.mediaType}</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#111915] mt-1">
                    {latestResult.cropName}
                  </h3>
                  <p
                    className={`text-sm font-semibold mt-1 ${
                      severityBadgeText[latestResult.severity]?.cls || "text-[#111915]"
                    }`}
                  >
                    {latestResult.conditionName} ·{" "}
                    {severityBadgeText[latestResult.severity]?.label || latestResult.severity}
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-xs text-[#526058]">{strings.aiConfidence}</div>
                  <div className="font-mono text-2xl font-bold text-[#15803d] tabular-nums">
                    {latestResult.confidencePercentage}%
                  </div>
                </div>
              </div>

              {/* Percentage Breakdown Strip */}
              <div className="grid grid-cols-3 divide-x divide-[#eef1ed] bg-[#f7f8f6] border border-[#eef1ed] rounded-lg py-4">
                <div className="px-4">
                  <div className="text-xs text-[#526058]">{strings.healthyFoliage}</div>
                  <div className="font-mono text-2xl font-bold text-[#15803d] tabular-nums mt-1">
                    {latestResult.healthPercentage}%
                  </div>
                </div>
                <div className="px-4">
                  <div className="text-xs text-[#526058]">{strings.affectedArea}</div>
                  <div className="font-mono text-2xl font-bold text-[#b45309] tabular-nums mt-1">
                    {latestResult.affectedPercentage}%
                  </div>
                </div>
                <div className="px-4">
                  <div className="text-xs text-[#526058]">{strings.aiConfidence}</div>
                  <div className="font-mono text-2xl font-bold text-[#111915] tabular-nums mt-1">
                    {latestResult.confidencePercentage}%
                  </div>
                </div>
              </div>

              {/* Visual Symptoms & Climate Advisory */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-lg bg-[#fafbf9] border border-[#eef1ed]">
                  <h4 className="font-semibold text-[#111915] mb-1.5">Observed Leaf Symptoms</h4>
                  <p className="text-xs text-[#44524a] leading-relaxed">
                    {latestResult.visualSymptoms}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#fafbf9] border border-[#eef1ed]">
                  <h4 className="font-semibold text-[#111915] mb-1.5">{strings.climateAdvisory}</h4>
                  <p className="text-xs text-[#44524a] leading-relaxed">
                    {latestResult.climateAdvisory}
                  </p>
                </div>
              </div>

              {/* Recommended Treatment Steps */}
              <div>
                <h4 className="font-display text-base font-semibold text-[#111915] mb-3">
                  {strings.treatmentPlan}
                </h4>
                <ol className="space-y-2">
                  {latestResult.treatmentSteps.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm text-[#2a3830] leading-relaxed"
                    >
                      <span className="font-mono text-xs font-semibold text-[#15803d] mt-1 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Best Fertilizer Recommendation WITH Analysis Photo */}
              <div className="pt-5 border-t border-[#eef1ed]">
                <h4 className="font-display text-base font-semibold text-[#111915] mb-3">
                  {strings.recommendedFertilizer}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch bg-[#f7f8f6] border border-[#dce2da] rounded-xl overflow-hidden">
                  <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto">
                    <SmartImage
                      src={FERTILIZER_IMAGES[latestResult.recommendedFertilizer.category]}
                      alt={latestResult.recommendedFertilizer.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-7 p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#15803d] font-medium flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Best Treatment Match · NPK {latestResult.recommendedFertilizer.npkRatio}</span>
                      </div>
                      <h5 className="font-display text-lg font-bold text-[#111915] mt-1">
                        {latestResult.recommendedFertilizer.name}
                      </h5>
                      <p className="text-xs text-[#44524a] mt-2 leading-relaxed">
                        {latestResult.recommendedFertilizer.whyRecommended}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#dce2da] text-xs">
                      <div>
                        <span className="text-[#526058] block">Dosage</span>
                        <span className="font-medium text-[#111915]">
                          {latestResult.recommendedFertilizer.dosage}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#526058] block">Timing</span>
                        <span className="font-medium text-[#111915]">
                          {latestResult.recommendedFertilizer.applicationTiming}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
