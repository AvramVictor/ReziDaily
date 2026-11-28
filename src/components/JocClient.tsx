"use client";

import dynamic from "next/dynamic";

// Jocul ține totul în localStorage și depinde de ziua din România, deci se
// randează doar în browser: fără nepotriviri la hidratare.
export const JocClient = dynamic(() => import("./JocRarisim").then((m) => m.JocRarisim), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 flex-col bg-[#101216]">
      <div className="mx-auto w-full max-w-xl px-4 py-5 sm:px-6 sm:py-8">
        <div className="mt-16 aspect-[4/3] w-full bg-[#1a1e24]" />
      </div>
    </div>
  ),
});
