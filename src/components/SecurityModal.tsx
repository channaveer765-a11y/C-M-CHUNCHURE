import { CheckCircle2, KeyRound, Lock, LogOut, Mail, Phone, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { TranslationStrings } from "../data/i18n";
import { UserProfile } from "../types";

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  authToken: string | null;
  guestWorkspaceId: string;
  currentDistrictId: string;
  currentLanguage: string;
  onAuthenticated: (user: UserProfile, token: string) => void;
  onProfileUpdated: (user: UserProfile) => void;
  onSignOut: () => void;
  strings: TranslationStrings;
}

export function SecurityModal({
  isOpen,
  onClose,
  user,
  authToken,
  guestWorkspaceId,
  currentDistrictId,
  currentLanguage,
  onAuthenticated,
  onProfileUpdated,
  onSignOut,
  strings,
}: SecurityModalProps) {
  const [contactType, setContactType] = useState<"mobile" | "email">("mobile");
  const [contactValue, setContactValue] = useState("");
  const [farmerName, setFarmerName] = useState("");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [maskedContact, setMaskedContact] = useState("");
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Profile editor fields when signed in
  const [editName, setEditName] = useState(user?.name || "");
  const [editAcres, setEditAcres] = useState(String(user?.farmSizeAcres ?? 5));
  const [editCrops, setEditCrops] = useState((user?.primaryCrops || ["Tomato", "Rice"]).join(", "));
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactType, contactValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not send OTP.");
      }
      setChallengeId(data.challengeId);
      setMaskedContact(data.maskedContact);
      setPreviewOtp(data.previewOtp || null);
      setOtpInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeId) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-workspace-id": guestWorkspaceId,
        },
        body: JSON.stringify({
          challengeId,
          otp: otpInput,
          name: farmerName,
          districtId: currentDistrictId,
          language: currentLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "OTP verification failed.");
      }
      setEditName(data.user.name);
      setEditAcres(String(data.user.farmSizeAcres));
      setEditCrops((data.user.primaryCrops || []).join(", "));
      onAuthenticated(data.user, data.token);
      setChallengeId(null);
      setPreviewOtp(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setError(null);
    setProfileSavedMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: editName,
          farmSizeAcres: Number(editAcres) || 5,
          primaryCrops: editCrops
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          districtId: currentDistrictId,
          language: currentLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not update profile.");
      }
      onProfileUpdated(data.user);
      setProfileSavedMsg("Profile and security settings updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="security-modal-title"
    >
      <div className="bg-white border border-[#dce2da] rounded-xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#eef1ed]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#15803d]" />
            <h2 id="security-modal-title" className="font-display text-lg font-semibold text-[#111915]">
              {strings.verifyOtpTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close security modal"
            className="p-1.5 rounded-lg text-[#526058] hover:bg-[#f7f8f6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-xs text-[#991b1b]">
              {error}
            </div>
          )}

          {user ? (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-[#f3f7f3] border border-[#d6e4d7] flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#14532d]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{strings.verifiedAccount}</span>
                  </div>
                  <p className="text-xs text-[#44524a] mt-1">
                    {user.contactType === "email" ? "Gmail" : "Mobile"}: <span className="font-mono">{user.contactValue}</span>
                  </p>
                  <p className="text-xs text-[#526058] mt-0.5">
                    OTP 2-Factor Security Active · Verified{" "}
                    <span className="font-mono tabular-nums">
                      {new Date(user.verifiedAt).toLocaleDateString()}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#991b1b] bg-white border border-[#fecaca] rounded-lg hover:bg-[#fef2f2] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#44524a] mb-1">
                    Farmer Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#44524a] mb-1">
                      Farm Area (Acres)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.1"
                      value={editAcres}
                      onChange={(e) => setEditAcres(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44524a] mb-1">
                      Primary Crops
                    </label>
                    <input
                      type="text"
                      value={editCrops}
                      onChange={(e) => setEditCrops(e.target.value)}
                      placeholder="Tomato, Paddy, Wheat"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
                    />
                  </div>
                </div>

                {profileSavedMsg && (
                  <p className="text-xs text-[#15803d] font-medium">{profileSavedMsg}</p>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-sm font-medium text-[#44524a] bg-[#f7f8f6] border border-[#cfd8cd] rounded-lg hover:bg-[#eef1ed] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#15803d] rounded-lg hover:bg-[#166534] cursor-pointer disabled:opacity-60"
                  >
                    {loading ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            </div>
          ) : !challengeId ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#eef1ed] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setContactType("mobile");
                    setContactValue("");
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    contactType === "mobile"
                      ? "bg-white text-[#111915] shadow-xs"
                      : "text-[#526058] hover:text-[#111915]"
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{strings.mobileOption}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setContactType("email");
                    setContactValue("");
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    contactType === "email"
                      ? "bg-white text-[#111915] shadow-xs"
                      : "text-[#526058] hover:text-[#111915]"
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{strings.gmailOption}</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44524a] mb-1">
                  Farmer Name (Optional)
                </label>
                <input
                  type="text"
                  value={farmerName}
                  onChange={(e) => setFarmerName(e.target.value)}
                  placeholder="e.g. Rajesh Gowda"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44524a] mb-1">
                  {contactType === "mobile" ? "Mobile Number (with country code)" : "Gmail / Email Address"}
                </label>
                <input
                  type={contactType === "email" ? "email" : "tel"}
                  value={contactValue}
                  onChange={(e) => setContactValue(e.target.value)}
                  required
                  placeholder={contactType === "mobile" ? "+91 9876543210" : "farmer@gmail.com"}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
                />
              </div>

              <div className="flex items-start gap-2 text-xs text-[#526058] bg-[#f7f8f6] p-3 rounded-lg border border-[#eef1ed]">
                <Lock className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                <span>
                  OTP verification binds your farm profile, saved leaf scan history, and district settings to a verified session.
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#15803d] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? "Generating OTP..." : strings.sendOtp}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3.5 rounded-lg bg-[#f3f7f3] border border-[#c5d9c7] text-xs text-[#14532d]">
                <p className="font-medium">
                  6-digit OTP issued for <span className="font-mono">{maskedContact}</span>
                </p>
                {previewOtp && (
                  <p className="mt-1.5">
                    Preview Verification Code:{" "}
                    <button
                      type="button"
                      onClick={() => setOtpInput(previewOtp)}
                      className="font-mono font-bold text-sm underline cursor-pointer"
                    >
                      {previewOtp}
                    </button>{" "}
                    (click to autofill)
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#44524a] mb-1">
                  Enter 6-Digit OTP Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#526058] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                    required
                    placeholder="123456"
                    className="w-full pl-9 pr-3 py-2 text-base font-mono tracking-widest bg-white border border-[#cfd8cd] rounded-lg focus:outline-none focus:border-[#15803d]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setChallengeId(null);
                    setPreviewOtp(null);
                    setError(null);
                  }}
                  className="px-4 py-2 text-xs font-medium text-[#526058] hover:text-[#111915] cursor-pointer"
                >
                  Change Contact
                </button>
                <button
                  type="submit"
                  disabled={loading || otpInput.length !== 6}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#15803d] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Verifying..." : strings.verifyAndSave}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
