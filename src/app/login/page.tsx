"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const redirectOrigin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectOrigin },
    });
    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Check your email for a magic link!");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="max-w-sm w-full space-y-4">
        <h1 className="text-2xl font-bold text-center text-green-700">
          Buyback Audit – Sign In
        </h1>
        <form onSubmit={handleSubmit} className="flex flex-col space-y-2">
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border rounded px-3 py-2"
          />
          <button
            type="submit"
            className="bg-green-600 text-white rounded py-2 hover:bg-green-700"
          >
            Send Magic Link
          </button>
        </form>
        {message && (
          <p className="text-center text-sm text-gray-600">{message}</p>
        )}
      </div>
    </main>
  );
}
