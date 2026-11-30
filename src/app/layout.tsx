// src/app/layout.tsx
import "../styles/globals.css";
import { supabase } from "@/lib/supabaseClient";
import { cookies } from "next/headers";
import Link from "next/link";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Server‑side check for session
  const { data: { user } } = await supabase.auth.getUser(cookies());

  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen">
        <nav className="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
          <Link href="/" className="text-green-700 font-bold text-xl">Buyback Audit</Link>
          <div>
            {user ? (
              <>
                <Link href="/history" className="mr-4 text-gray-600 hover:underline">History</Link>
                <form action="/api/auth/logout" method="post" className="inline">
                  <button type="submit" className="text-gray-600 hover:underline">Logout</button>
                </form>
              </>
            ) : (
              <Link href="/login" className="text-gray-600 hover:underline">Login</Link>
            )}
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
