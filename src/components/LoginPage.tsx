import React from "react";
import type { User } from "../types";
import { saveUser } from "../lib/storage";

interface LoginPageProps {
  onLogin: (user: User) => void;
}

const PLACEHOLDER_USER: User = {
  id: "user-1",
  name: "Alex Chen",
  email: "alex@example.com",
  avatar: "AC",
};

export default function LoginPage({ onLogin }: LoginPageProps) {
  function handleLogin() {
    saveUser(PLACEHOLDER_USER);
    onLogin(PLACEHOLDER_USER);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center px-4">
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative w-full max-w-sm animate-fadeIn">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-500 mb-4 shadow-lg">
            <span className="text-2xl">🏠</span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            NestIQ
          </h1>
          <p className="mt-1 text-sm text-blue-300">
            Your housing decision assistant
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="px-8 pt-8 pb-6">
            <h2 className="text-lg font-semibold text-gray-900 text-center">
              Sign in to continue
            </h2>
            <p className="mt-1 text-xs text-gray-400 text-center">
              Compare apartments. Make smarter decisions.
            </p>

            <div className="mt-6 flex flex-col gap-3">
              {/* Apple */}
              <button
                onClick={handleLogin}
                className="flex items-center justify-center gap-3 w-full px-4 py-2.5 bg-black text-white rounded-lg text-sm font-medium hover:bg-gray-900 transition-colors"
              >
                <AppleIcon />
                Continue with Apple
              </button>

              {/* Google */}
              <button
                onClick={handleLogin}
                className="flex items-center justify-center gap-3 w-full px-4 py-2.5 bg-white text-gray-800 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                <GoogleIcon />
                Continue with Google
              </button>
            </div>
          </div>

          <div className="px-8 pb-6 pt-2">
            <p className="text-center text-xs text-gray-400">
              By signing in, you agree to our{" "}
              <span className="underline cursor-pointer hover:text-gray-600">
                Terms
              </span>{" "}
              and{" "}
              <span className="underline cursor-pointer hover:text-gray-600">
                Privacy Policy
              </span>
              .
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-blue-400 opacity-60">
          Preview mode — sign-in is simulated
        </p>
      </div>
    </div>
  );
}

function AppleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 17 17" fill="currentColor">
      <path d="M8.93 3.6c.74-.9 1.86-1.5 3.07-1.5.1 1.37-.4 2.73-1.1 3.72-.7.96-1.8 1.7-3 1.6-.1-1.33.43-2.73 1.03-3.82zM5.3 5.7c-1.33 0-2.75.85-3.63 2.38-.85 1.5-.97 4.36.63 6.72.53.77 1.23 1.7 2.18 1.7.87 0 1.14-.52 2.28-.52 1.15 0 1.35.52 2.28.5.97-.01 1.6-.85 2.18-1.7.7-1.02.99-2 1-2.03-.02-.01-1.93-.72-1.95-2.88-.02-1.8 1.54-2.73 1.6-2.77-.85-1.2-2.17-1.4-2.67-1.4-.87 0-1.7.5-2.18.52-.45.01-.97-.52-1.72-.52z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
