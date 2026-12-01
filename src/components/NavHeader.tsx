"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import type { User } from "@supabase/supabase-js";

export function NavHeader() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <nav className="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
      <Link href="/" className="text-green-700 font-bold text-xl">
        Buyback Audit
      </Link>
      <div>
        {user ? (
          <>
            <Link href="/history" className="mr-4 text-gray-600 hover:underline">
              History
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-gray-600 hover:underline"
            >
              Logout
            </button>
          </>
        ) : (
          <Link href="/login" className="text-gray-600 hover:underline">
            Login
          </Link>
        )}
      </div>
    </nav>
  );
}
