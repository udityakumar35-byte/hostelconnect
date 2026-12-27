import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Car,
  ClipboardList,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Moon,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.3 7.3l3.2 2.3C7.4 7.7 9.5 6.1 12 6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 8.2 2.2 4.9 4.4 3.3 7.3z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1-3.4 1-2.5 0-4.7-1.7-5.4-4l-3.2 2.5C4.9 19.6 8.2 21.8 12 21.8z"
      />
      <path
        fill="#4285F4"
        d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1 2.3-2 3l3 2.5c1.8-1.6 3-4.1 3-7.8z"
      />
    </svg>
  );
}

function ConstellationGraphic() {
  return (
    <svg
      className="w-60 h-32 mx-auto mb-4 pointer-events-none select-none"
      viewBox="0 0 260 130"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <filter id="nodeGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Connected node lines */}
      <path
        d="M32 22 L95 92 L152 44 L218 82"
        stroke="#3b82f6"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M78 86 L152 44 L232 26"
        stroke="#6366f1"
        strokeOpacity="0.45"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Glowing nodes */}
      <circle cx="32" cy="22" r="3" fill="#2563eb" filter="url(#nodeGlow)" />
      <circle cx="95" cy="92" r="2.8" fill="#3b82f6" filter="url(#nodeGlow)" />
      <circle cx="152" cy="44" r="3.6" fill="#4f46e5" filter="url(#nodeGlow)" />
      <circle cx="218" cy="82" r="3.2" fill="#2563eb" filter="url(#nodeGlow)" />
      <circle cx="232" cy="26" r="2.4" fill="#6366f1" filter="url(#nodeGlow)" />
      <circle cx="78" cy="86" r="2.2" fill="#60a5fa" />
    </svg>
  );
}

export default function AuthPage({ initialView = "login" }) {
  const { login, loginWithOtp, register } = useAuth();
  const navigate = useNavigate();
  // view: "login" | "register" | "forgot" | "reset" | "magic" | "otp" | "site"
  const [view, setView] = useState(initialView);

  useEffect(() => {
    setView(initialView);
    setErrorType("");
    setErrorMsg("");
    setInfoMsg("");
  }, [initialView]);
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("hc_dark_mode") === "true");

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("hc_dark_mode", String(next));
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const [errorType, setErrorType] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    studentId: "",
    hostelBlock: "",
    roomNumber: "",
  });

  useEffect(() => {
    apiClient
      .get("/hostels")
      .then((res) => setHostels(Array.isArray(res.data) ? res.data : []))
      .catch(() => setHostels([]));
  }, []);

  useEffect(() => {
    const selected = hostels.find((h) => h.name === form.hostelBlock);
    if (!selected) {
      setRooms([]);
      return;
    }
    apiClient
      .get("/rooms", { params: { hostelId: selected.id } })
      .then((res) => setRooms(Array.isArray(res.data) ? res.data : []))
      .catch(() => setRooms([]));
  }, [form.hostelBlock, hostels]);

  const clearFeedback = () => {
    setErrorType("");
    setErrorMsg("");
    setInfoMsg("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      await login(form.email, form.password);
    } catch (err) {
      const msg = err?.message || "Unable to sign in.";
      if (msg.toLowerCase().includes("invalid email or password") || msg.toLowerCase().includes("password")) {
        setErrorType("bad_password");
        setErrorMsg("That password is not right.");
      } else {
        setErrorType("generic");
        setErrorMsg(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (form.password.length < 6) {
      setErrorType("generic");
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      await register(form);
    } catch (err) {
      setErrorType("generic");
      setErrorMsg(err?.message || "Could not create account.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleClick = () => {
    clearFeedback();
    setInfoMsg(
      "Google OAuth is not configured on this local campus server. Please sign in with your HostelConnect email below or choose a quick demo role."
    );
  };

  const handleSendMagicCode = async (e) => {
    e?.preventDefault();
    clearFeedback();
    if (!form.email.trim()) {
      setErrorType("generic");
      setErrorMsg("Enter your HostelConnect email address first.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await apiClient.post("/auth/send-otp", { email: form.email.trim() });
      setOtpCode("");
      setView("otp");
      const previewNote = data?.demoOtp ? ` Local preview code: ${data.demoOtp}` : "";
      setInfoMsg(`${data?.message || `6-digit code sent to ${form.email.trim()}.`}${previewNote}`);
    } catch (err) {
      setErrorType("generic");
      setErrorMsg(err?.message || "Failed to send verification code.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      await loginWithOtp(form.email.trim(), otpCode.trim());
    } catch (err) {
      setErrorType("generic");
      setErrorMsg(err?.message || "Invalid or expired verification code.");
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e?.preventDefault();
    clearFeedback();
    if (!form.email.trim()) {
      setErrorType("generic");
      setErrorMsg("Enter your registered HostelConnect email first.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await apiClient.post("/auth/forgot-password", { email: form.email.trim() });
      setOtpCode("");
      setResetNewPassword("");
      setResetConfirmPassword("");
      setView("reset");
      const previewNote = data?.demoOtp ? ` Local preview code: ${data.demoOtp}` : "";
      setInfoMsg(`${data?.message || `Reset code sent to ${form.email.trim()}.`}${previewNote}`);
    } catch (err) {
      setErrorType("generic");
      setErrorMsg(err?.message || "Could not send password reset code.");
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (resetNewPassword.trim().length < 6) {
      setErrorType("generic");
      setErrorMsg("New password must be at least 6 characters.");
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setErrorType("generic");
      setErrorMsg("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await apiClient.post("/auth/reset-password", {
        email: form.email.trim(),
        otp: otpCode.trim(),
        newPassword: resetNewPassword.trim(),
      });
      setOtpCode("");
      setResetNewPassword("");
      setResetConfirmPassword("");
      setForm((prev) => ({ ...prev, password: "" }));
      setView("login");
      setInfoMsg(data?.message || "Password reset successfully. Sign in with your new password.");
    } catch (err) {
      setErrorType("generic");
      setErrorMsg(err?.message || "Could not reset password.");
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (email, password) => {
    clearFeedback();
    setView("login");
    setForm((prev) => ({ ...prev, email, password }));
  };

  if (view === "site") {
    return (
      <div className="min-h-screen bg-[#eef4ff] text-slate-900 flex flex-col">
        <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white flex items-center justify-center shadow-sm">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-display font-bold text-lg tracking-tight text-blue-600">HostelConnect</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold shadow-sm transition-all"
              >
                Sign in
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-5xl mx-auto px-6 py-16 w-full">
          <div className="max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full bg-white border border-blue-100 text-xs font-semibold text-blue-600 mb-4 shadow-2xs">
              Campus Residential Operations
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
              One portal for hostel complaints, maintenance, and college transport.
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Built for students, wardens, maintenance staff, staff managers, and hostel administrators across Takshila Hostel, Tejaswini Hostel, and Nalanda Hostel.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold shadow-md shadow-blue-500/20"
              >
                Sign in to portal
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-5 mt-14">
            {[
              [ClipboardList, "Fast Complaint Tracking", "Submit issues with photos and track updates from assignment to completion."],
              [Building2, "Three Campus Hostels", "Dedicated room directories for Takshila (Boys), Tejaswini (Girls), and Nalanda (Boys)."],
              [Car, "Approved Vehicle Dispatch", "Request campus vehicles for hospital visits and official trips with warden approval."],
            ].map(([Icon, title, desc]) => (
              <div key={title} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="font-display font-bold text-sm text-slate-900">{title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen auth-page-bg bg-gradient-to-br from-[#eef4ff] via-[#f4f7ff] to-[#e8eeff] flex flex-col items-center justify-center p-4 sm:p-6">
      {/* Subtle top back link */}
      <div className="w-full max-w-[820px] flex items-center justify-between mb-3 px-1">
        <button
          type="button"
          onClick={() => {
            clearFeedback();
            navigate("/");
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to HostelConnect
        </button>
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
            Takshila • Tejaswini • Nalanda Campus Portal
          </span>
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Two-Panel Split Card matching Travel Connect reference */}
      <div className="w-full max-w-[820px] bg-white rounded-3xl shadow-2xl shadow-blue-950/10 border border-white overflow-hidden grid md:grid-cols-2">
        {/* Left Branded Constellation Panel */}
        <div
          className="hidden md:flex auth-brand-panel flex-col items-center justify-center p-10 text-center relative border-r border-slate-100"
          style={{
            backgroundColor: "#f4f8ff",
            backgroundImage: "radial-gradient(rgba(148, 163, 184, 0.25) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        >
          <ConstellationGraphic />

          <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 mb-4">
            <ArrowRight className="w-5 h-5" />
          </div>

          <h2 className="font-display text-2xl font-extrabold tracking-tight text-blue-600">
            HostelConnect
          </h2>
          <p className="text-xs text-slate-500 mt-2.5 leading-relaxed max-w-[240px]">
            Sign in to access your smart hostel dashboard and connect with wardens, maintenance staff &amp; transport.
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="p-7 sm:p-10 bg-white flex flex-col justify-center">
          {/* Mobile compact brand mark */}
          <div className="md:hidden flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white flex items-center justify-center">
              <ArrowRight className="w-4 h-4" />
            </div>
            <span className="font-display font-extrabold text-lg text-blue-600">HostelConnect</span>
          </div>

          <div className="mb-5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {view === "login" && "Welcome back"}
              {view === "register" && "Warden-Verified Registration"}
              {view === "forgot" && "Reset password"}
              {view === "reset" && "Create new password"}
              {view === "magic" && "Magic link sign in"}
              {view === "otp" && "One-time code"}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {view === "login" && "Sagar Institute of Science, Technology & Research (SISTec-R), Ratibad"}
              {view === "register" && "Authorized SISTec-R Ratibad Campus hostel residents only"}
              {view === "forgot" && "Receive a 6-digit password reset code via email"}
              {view === "reset" && `Enter the 6-digit reset code sent to ${form.email}`}
              {view === "magic" && "Get a 6-digit verification code by email"}
              {view === "otp" && `Enter the 6-digit code sent to ${form.email}`}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              {errorMsg}{" "}
              {errorType === "bad_password" && (
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setView("forgot");
                  }}
                  className="font-semibold underline text-rose-900 hover:text-rose-700"
                >
                  Reset it?
                </button>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
              {infoMsg}
            </div>
          )}

          {/* LOGIN VIEW */}
          {view === "login" && (
            <>
              <button
                type="button"
                onClick={handleGoogleClick}
                className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-2.5 shadow-2xs transition-colors"
              >
                <GoogleIcon />
                <span>Login with Google</span>
              </button>

              <div className="relative my-4 flex items-center">
                <div className="flex-1 border-t border-slate-200" />
                <span className="px-3 text-xs text-slate-400">or</span>
                <div className="flex-1 border-t border-slate-200" />
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email <span className="text-blue-600">*</span>
                  </label>
                  <input
                    id="login-email"
                    required
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Enter your email address"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password <span className="text-blue-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      required
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Enter your password"
                      className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-blue-500/25 transition-all disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{busy ? "Signing in..." : "Sign in"}</span>
                  {!busy && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              <div className="mt-4 text-center space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setView("forgot");
                  }}
                  className="block mx-auto text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Forgot password?
                </button>

                <div className="flex items-center justify-center gap-3 text-[11px] text-slate-400 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      clearFeedback();
                      setView("magic");
                    }}
                    className="inline-flex items-center gap-1 hover:text-slate-700 transition-colors"
                  >
                    <KeyRound className="w-3 h-3" /> Magic link
                  </button>
                </div>
              </div>

              <p className="mt-4 text-[10px] text-slate-400 text-center flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                Protected campus access — your hostel data stays private.
              </p>
            </>
          )}

          {/* MAGIC LINK VIEW */}
          {view === "magic" && (
            <form onSubmit={handleSendMagicCode} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Campus Email *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Enter your email address"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-blue-500/25"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {busy ? "Sending code..." : "Send one-time code"}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setView("login");
                }}
                className="w-full text-xs font-medium text-blue-600 hover:underline py-1"
              >
                ← Back to sign in
              </button>
            </form>
          )}

          {/* OTP VIEW */}
          {view === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">6-digit code *</label>
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-center font-mono text-lg tracking-[0.4em] focus:outline-none focus:border-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={busy || otpCode.length < 6}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {busy ? "Verifying..." : "Verify & sign in"}
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSendMagicCode}
                  className="font-medium text-blue-600 hover:underline disabled:opacity-50"
                >
                  Resend code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setView("login");
                  }}
                  className="font-medium text-slate-500 hover:text-slate-800 hover:underline"
                >
                  Use password instead
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD VIEW */}
          {view === "forgot" && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Registered Email *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Enter your email address"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-blue-500/25"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {busy ? "Sending reset code..." : "Send reset code"}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setView("login");
                }}
                className="w-full text-xs font-medium text-blue-600 hover:underline py-1"
              >
                ← Back to sign in
              </button>
            </form>
          )}

          {/* RESET PASSWORD VIEW (6-digit code + new password) */}
          {view === "reset" && (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">6-digit Reset Code *</label>
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 text-center font-mono text-lg tracking-[0.4em] focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Password *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={busy || otpCode.length < 6}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {busy ? "Updating password..." : "Reset password"}
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleForgotSubmit}
                  className="font-medium text-blue-600 hover:underline disabled:opacity-50"
                >
                  Resend reset code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setView("login");
                  }}
                  className="font-medium text-slate-500 hover:text-slate-800 hover:underline"
                >
                  ← Back to sign in
                </button>
              </div>
            </form>
          )}

          {/* WARDEN-ONLY REGISTRATION NOTICE */}
          {view === "register" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 space-y-2 text-xs text-slate-700 leading-relaxed">
                <div className="flex items-center gap-2 text-blue-800 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                  <span>Public Self-Registration Disabled</span>
                </div>
                <p>
                  To protect <strong>Sagar Institute of Science, Technology &amp; Research (SISTec-R), Ratibad Campus</strong> hostels from unauthorized or fake complaints, only your <strong>Hostel Warden</strong> or <strong>Hostel Admin</strong> can register student accounts across Takshila, Tejaswini, and Nalanda Hostels.
                </p>
                <p className="text-slate-600">
                  Please meet your Hostel Warden with your SISTec-R enrollment ID and allotted hostel room number to activate your HostelConnect login.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  navigate("/login");
                }}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-blue-500/25"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Sign in</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quiet quick-fill role strip below the split card */}
      {view === "login" && (
        <div className="mt-5 text-center">
          <p className="text-[11px] font-medium text-slate-400 mb-2">Quick-fill campus accounts</p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {[
              ["Student", "student@hostelconnect.edu", "Student@123"],
              ["Warden", "warden@hostelconnect.edu", "Warden@123"],
              ["Staff Mgr", "staffmanager@hostelconnect.edu", "Manager@123"],
              ["Admin", "admin@hostelconnect.edu", "Admin@123"],
            ].map(([label, email, pass]) => (
              <button
                key={label}
                type="button"
                onClick={() => quickFill(email, pass)}
                className="px-2.5 py-1 rounded-lg border border-slate-200/90 bg-white/80 hover:bg-white text-[11px] font-medium text-slate-600 shadow-2xs transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
