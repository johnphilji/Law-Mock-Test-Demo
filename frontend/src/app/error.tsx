"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="bg-paper flex min-h-[70vh] items-center">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-accent-600">Something went wrong</p>
        <h1 className="mt-4 max-w-xl font-display text-4xl font-semibold leading-[1.1] tracking-[-0.015em] text-brand-950 sm:text-5xl">
          We couldn&apos;t load this page.
        </h1>
        <p className="mt-5 max-w-lg text-[17px] leading-[1.7] text-[#5a5145]">
          This is usually temporary. Try again; if it keeps happening, email support@educhase.com
          {error.digest ? ` and quote reference ${error.digest}` : ""}.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <button type="button" onClick={() => retry()} className="btn-brand rounded-md px-5 py-3 text-[15px] font-semibold">
            Try again
          </button>
          <Link href="/" className="rounded-md border border-[#d9d3cb] bg-white px-5 py-3 text-[15px] font-semibold text-brand-900 hover:border-brand-300">
            Go to home page
          </Link>
        </div>
      </div>
    </main>
  );
}
