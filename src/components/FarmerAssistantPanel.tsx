import { Loader2, MessageSquareText, Mic, MicOff, Send, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getLanguageOption, TranslationStrings } from "../data/i18n";
import { AssistantMessage, DistrictOption, ScanRecord, TelemetryData } from "../types";

interface FarmerAssistantPanelProps {
  district: DistrictOption;
  languageCode: string;
  telemetry: TelemetryData | null;
  latestScan: ScanRecord | null;
  strings: TranslationStrings;
}

export function FarmerAssistantPanel({
  district,
  languageCode,
  telemetry,
  latestScan,
  strings,
}: FarmerAssistantPanelProps) {
  const lang = getLanguageOption(languageCode);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: "welcome",
      role: "model",
      text: `Namaste! I am SmartAi Farmer Assistant. Ask me anything about crops in ${district.name}, leaf diseases, fertilizer dosage, irrigation, or market prices in ${lang.nativeName}.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const stopAnyPlayback = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  useEffect(() => {
    return () => {
      stopAnyPlayback();
    };
  }, []);

  const speakResponse = async (msgId: string, text: string) => {
    stopAnyPlayback();
    setSpeakingId(msgId);
    try {
      const res = await fetch("/api/assistant/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        throw new Error("TTS fallback");
      }
      const data = (await res.json()) as { audioBase64?: string };
      if (!data.audioBase64) throw new Error("Empty audio");
      const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
      activeAudioRef.current = audio;
      audio.onended = () => setSpeakingId(null);
      audio.onerror = () => setSpeakingId(null);
      await audio.play();
    } catch {
      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang.speechLang;
        utterance.onend = () => setSpeakingId(null);
        utterance.onerror = () => setSpeakingId(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setSpeakingId(null);
      }
    }
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    setError(null);

    const userMsg: AssistantMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText("");
    setSending(true);

    try {
      const latestScanSummary = latestScan
        ? `${latestScan.cropName} (${latestScan.conditionName}, ${latestScan.healthPercentage}% healthy, fertilizer: ${latestScan.recommendedFertilizer.name})`
        : undefined;

      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          languageName: lang.name,
          districtName: `${district.name}, ${district.country}`,
          history: nextHistory.slice(-10).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          telemetry: telemetry
            ? {
                humidity: telemetry.humidity,
                soilMoisture: telemetry.soilMoisture,
                windSpeed: telemetry.windSpeed,
                windDirection: telemetry.windDirectionCompass,
                temperature: telemetry.temperature,
              }
            : undefined,
          latestScanSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not get assistant reply.");
      }

      const botMsg: AssistantMessage = {
        id: `m_${Date.now()}`,
        role: "model",
        text: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);

      if (voiceEnabled && data.reply) {
        speakResponse(botMsg.id, data.reply);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assistant conversation failed.");
    } finally {
      setSending(false);
    }
  };

  const speechRecognitionRef = useRef<any>(null);

  const toggleVoiceRecording = async () => {
    setError(null);
    if (recording) {
      if (speechRecognitionRef.current) {
        speechRecognitionRef.current.stop();
        speechRecognitionRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      setRecording(false);
      return;
    }

    // Prefer native browser SpeechRecognition for instant offline/browser transcription
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        speechRecognitionRef.current = recognition;
        recognition.lang = lang.speechLang;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setRecording(true);
        };

        recognition.onresult = (event: any) => {
          const transcript = event.results?.[0]?.[0]?.transcript;
          if (transcript) {
            sendMessage(transcript);
          }
        };

        recognition.onerror = (ev: any) => {
          setRecording(false);
          speechRecognitionRef.current = null;
          if (ev.error !== "no-speech") {
            setError(`Voice recognition: ${ev.error}. You can also type your question.`);
          }
        };

        recognition.onend = () => {
          setRecording(false);
          speechRecognitionRef.current = null;
        };

        recognition.start();
        return;
      } catch {
        // Fall back to MediaRecorder
      }
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone access is not supported in this browser. Please type your question.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size < 100) return;

        try {
          setSending(true);
          const base64 = await new Promise<string>((resolve) => {
            const r = new FileReader();
            r.onload = () => {
              const resStr = String(r.result);
              resolve(resStr.split(",")[1] || "");
            };
            r.readAsDataURL(blob);
          });

          const trRes = await fetch("/api/assistant/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: blob.type || "audio/webm",
              languageName: lang.name,
            }),
          });
          const trData = await trRes.json();
          if (!trRes.ok) {
            throw new Error(trData.error || "Voice transcription unavailable.");
          }
          setSending(false);
          if (trData.transcript) {
            await sendMessage(trData.transcript);
          }
        } catch {
          setSending(false);
          setError("Voice input could not be transcribed. Please type your message.");
        }
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Microphone permission denied (${err.message}). Please type your question below.`
          : "Could not access microphone."
      );
    }
  };

  const quickPrompts = [
    `What fertilizer is best for ${district.majorCrops[0] || "Tomato"} right now?`,
    `Is today's wind (${telemetry?.windSpeed ?? 10} km/h) safe for spraying?`,
    `How should I irrigate with ${telemetry?.soilMoisture ?? 45}% soil moisture?`,
  ];

  return (
    <section className="bg-white border border-[#dce2da] rounded-xl overflow-hidden flex flex-col">
      <div className="px-6 py-4 border-b border-[#eef1ed] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <MessageSquareText className="w-5 h-5 text-[#15803d]" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#111915]">
              {strings.assistantTitle}
            </h2>
            <p className="text-xs text-[#526058]">
              Language: <strong className="text-[#111915]">{lang.nativeName}</strong> · District:{" "}
              {district.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (voiceEnabled) stopAnyPlayback();
            setVoiceEnabled((v) => !v);
          }}
          className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap ${
            voiceEnabled
              ? "bg-[#eef4ee] border-[#c5d9c7] text-[#14532d]"
              : "bg-[#f7f8f6] border-[#cfd8cd] text-[#526058]"
          }`}
        >
          {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{voiceEnabled ? "Voice Replies On" : "Voice Replies Muted"}</span>
        </button>
      </div>

      {/* Quick Prompts */}
      <div className="px-6 py-3 bg-[#fafbf9] border-b border-[#eef1ed] flex flex-wrap gap-2">
        {quickPrompts.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => sendMessage(p)}
            disabled={sending}
            className="text-xs px-3 py-1.5 rounded-lg bg-white border border-[#dce2da] text-[#2a3830] hover:border-[#15803d] hover:text-[#15803d] transition-colors cursor-pointer text-left"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="p-6 space-y-4 min-h-[340px] max-h-[480px] overflow-y-auto bg-[#fcfdfb]">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? "bg-[#15803d] text-white"
                    : "bg-white border border-[#dce2da] text-[#111915]"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>
                {!isUser && (
                  <div className="mt-2 pt-2 border-t border-[#eef1ed] flex items-center justify-between gap-4 text-[11px] text-[#526058]">
                    <span className="font-mono tabular-nums">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakingId === msg.id
                          ? stopAnyPlayback()
                          : speakResponse(msg.id, msg.text)
                      }
                      className="inline-flex items-center gap-1 text-[#15803d] font-medium hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{speakingId === msg.id ? "Stop" : "Listen"}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {sending && (
          <div className="flex items-center gap-2 text-xs text-[#526058]">
            <Loader2 className="w-4 h-4 animate-spin text-[#15803d]" />
            <span>SmartAi is preparing agronomy advice in {lang.nativeName}...</span>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {error && (
        <div className="mx-6 mb-3 p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-xs text-[#991b1b]">
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(inputText);
        }}
        className="p-4 bg-white border-t border-[#eef1ed] flex items-center gap-2.5"
      >
        <button
          type="button"
          onClick={toggleVoiceRecording}
          className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            recording
              ? "bg-[#b91c1c] text-white"
              : "bg-[#eef4ee] text-[#14532d] border border-[#c5d9c7] hover:bg-[#e2ece3]"
          }`}
        >
          {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          <span>{recording ? strings.stopSpeaking : strings.speakNow}</span>
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={strings.assistantPlaceholder}
          className="flex-1 px-3.5 py-2.5 text-sm bg-[#fafbf9] border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
        />

        <button
          type="submit"
          disabled={sending || !inputText.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium bg-[#15803d] text-white rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{strings.send}</span>
        </button>
      </form>
    </section>
  );
}
