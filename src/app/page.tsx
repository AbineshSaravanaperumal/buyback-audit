// src/app/page.tsx
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-8">
      <h1 className="text-4xl font-bold text-green-700 mb-6">
        Buyback Audit
      </h1>
      <p className="text-lg text-gray-700 mb-8">
        Discover where your time and energy leak and get concrete actions.
      </p>
      <Link
        href="/audit"
        className="rounded bg-green-600 px-6 py-3 text-white hover:bg-green-700 transition"
      >
        Run my audit
      </Link>
    </main>
  );
}
