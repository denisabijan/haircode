import { useState, type FormEvent } from "react";
import { X, ArrowRight } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth, firebaseReady } from "../firebase";
export default function AuthDialog({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<"signIn" | "signUp" | "reset">("signIn");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!auth) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "reset") {
        await sendPasswordResetEmail(auth, email);
        setError("If this address has an account, a reset email will be sent.");
      } else {
        if (mode === "signUp")
          await createUserWithEmailAndPassword(auth, email, password);
        else await signInWithEmailAndPassword(auth, email, password);
        onClose();
      }
    } catch (e) {
      const code = (e as { code?: string }).code;
      const messages: Record<string, string> = {
        "auth/operation-not-allowed":
          "Enable Email/Password in Firebase Authentication first.",
        "auth/invalid-api-key": "Check the Firebase Web apiKey in .env.local.",
        "auth/email-already-in-use":
          "This email already has an account. Sign in instead.",
        "auth/invalid-credential": "Email or password is not correct.",
        "auth/weak-password": "Choose a password with at least six characters.",
        "auth/network-request-failed": "Network error. Check your connection.",
      };
      setError(
        messages[code || ""] ||
          "Authentication failed. Check email, password and Firebase configuration.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-button close"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={21} />
        </button>
        <span className="wordmark">haircode.</span>
        <h2 id="auth-title">
          {mode === "signUp"
            ? "Make it yours."
            : mode === "reset"
              ? "Reset password."
              : "Welcome back."}
        </h2>
        <p>
          Save your personal hair profile, routine and product journal across
          devices.
        </p>
        {!firebaseReady ? (
          <>
            <div className="notice">
              Firebase is not configured. Run npm run setup in your project
              folder, then restart the website. You can explore the local demo
              meanwhile.
            </div>
            <button className="primary full" onClick={onClose}>
              Continue in demo <ArrowRight size={18} />
            </button>
          </>
        ) : (
          <form onSubmit={submit}>
            <label>
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {mode !== "reset" && (
              <label>
                Password
                <input
                  type="password"
                  minLength={6}
                  required
                  autoComplete={
                    mode === "signUp" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            )}
            {error && (
              <p role="status" className="notice">
                {error}
              </p>
            )}
            <button className="primary full" disabled={busy}>
              {busy
                ? "Please wait…"
                : mode === "signUp"
                  ? "Create account"
                  : mode === "reset"
                    ? "Send reset email"
                    : "Sign in"}{" "}
              <ArrowRight size={18} />
            </button>
            <div className="auth-links">
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setMode(mode === "signIn" ? "signUp" : "signIn");
                  setError("");
                }}
              >
                {mode === "signIn" ? "Create an account" : "Back to sign in"}
              </button>
              {mode !== "reset" && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setMode("reset");
                    setError("");
                  }}
                >
                  Forgot password?
                </button>
              )}
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
