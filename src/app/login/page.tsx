"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  GraduationCap,
  ArrowRight,
  Lock,
  Mail,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  X,
  Send,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoginFormSkeleton } from "@/components/page-skeletons";
import { ThemeToggle } from "@/components/theme-toggle";
import { authenticateSignIn, requestStudentPasswordHelp } from "@/utils/auth-helpers";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRegistered = searchParams.get("registered");
  const prefilledEmail = searchParams.get("email");

  const [identifier, setIdentifier] = useState(prefilledEmail || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Forgot Password Help Modal State
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [helpIdentifier, setHelpIdentifier] = useState("");
  const [isSendingHelp, setIsSendingHelp] = useState(false);
  const [helpFeedback, setHelpFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleRequestPasswordHelp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!helpIdentifier.trim()) {
      setHelpFeedback({
        type: "error",
        text: "Please enter your email address or full name.",
      });
      return;
    }
    setIsSendingHelp(true);
    setHelpFeedback(null);
    const res = await requestStudentPasswordHelp(helpIdentifier.trim());
    setIsSendingHelp(false);

    if (res.success) {
      setHelpFeedback({
        type: "success",
        text:
          res.message ||
          "Your teacher has been notified! Please ask your teacher for your new password.",
      });
    } else {
      setHelpFeedback({
        type: "error",
        text: res.error || "Could not send request. Please ask your teacher directly.",
      });
    }
  };

  const successBanner = isRegistered
    ? "Account created successfully! Please sign in with your credentials."
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setErrorMessage("Please enter your registered email address or username.");
      return;
    }
    setErrorMessage("");
    setIsLoading(true);

    try {
      const result = await authenticateSignIn(identifier, password);
      if (!result.success || !result.user) {
        setErrorMessage(result.message || "Invalid account credentials. Please sign up first.");
        setIsLoading(false);
        return;
      }

      if (result.user.role === "teacher") {
        router.push("/teacher");
      } else {
        router.push("/dashboard/badges");
      }
    } catch {
      setErrorMessage("Unable to sign in. Please check your credentials.");
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white py-8 px-6 shadow-[0_2px_12px_rgba(15,23,42,0.06)] rounded-2xl border border-slate-200 sm:px-10">
      <form onSubmit={handleSubmit} className="space-y-4">
        {successBanner && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>{successBanner}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="identifier"
            className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            Email or Username
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
              placeholder="Enter your email address"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <label className="flex items-center gap-2 text-slate-600 font-medium cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500/20"
            />
            <span>Remember this device</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setHelpIdentifier(identifier);
              setHelpFeedback(null);
              setIsForgotOpen(true);
            }}
            className="font-semibold text-blue-600 hover:text-blue-500 cursor-pointer"
          >
            Forgot password?
          </button>
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl shadow-sm shadow-blue-200 text-sm h-11 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {isLoading ? (
            <span>Verifying Account...</span>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </form>

      {/* Direct Sign-Up Link */}
      <div className="mt-6 text-center text-xs">
        <span className="text-slate-500">Don&apos;t have an account? </span>
        <Link
          href="/signup"
          className="font-bold text-blue-600 hover:text-blue-700 hover:underline"
        >
          Create an account
        </Link>
      </div>

      {/* ── Forgot Password Help Modal (Teacher-Assisted Reset) ──────── */}
      {isForgotOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => !isSendingHelp && setIsForgotOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center flex-shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Forgot Your Password?
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Ask your teacher to reset your ReadSmart password
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {helpFeedback?.type === "success" ? (
              <div className="py-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-black text-slate-900">
                    Help Request Sent!
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {helpFeedback.text}
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => setIsForgotOpen(false)}
                  className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
                >
                  Back to Sign In
                </Button>
              </div>
            ) : (
              <form onSubmit={handleRequestPasswordHelp} className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Enter your student email or full name below to notify your teacher. Your teacher can reset your password in one click from <strong>Student Records</strong>.
                </p>

                {helpFeedback?.type === "error" && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <span>{helpFeedback.text}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="helpIdentifier"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                  >
                    Student Email or Full Name
                  </label>
                  <input
                    id="helpIdentifier"
                    type="text"
                    required
                    autoFocus
                    value={helpIdentifier}
                    onChange={(e) => setHelpIdentifier(e.target.value)}
                    placeholder="e.g. juan.delacruz@gmail.com or Juan Dela Cruz"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSendingHelp}
                    onClick={() => setIsForgotOpen(false)}
                    className="rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSendingHelp}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSendingHelp ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{isSendingHelp ? "Sending..." : "Notify My Teacher"}</span>
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 border-t-2 border-blue-600 relative">
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle variant="floating" />
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand Logo */}
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-2xl shadow-sm shadow-blue-200">
            <GraduationCap className="w-7 h-7" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">
          ReadSmart Learning Platform
        </h2>
        <p className="mt-1 text-center text-xs text-slate-500 font-medium">
          Pedro Victorina Calo Elementary School · Reading Comprehension
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Suspense fallback={<LoginFormSkeleton />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
