"use client";

import dynamic from "next/dynamic";

// La fel ca jocul cu diagnostice: doar în browser (localStorage, ziua din
// România), deci fără nepotriviri la hidratare.
export const JocRarClient = dynamic(() => import("./JocRar").then((m) => m.JocRar), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 flex-col bg-[#101216]">
      <div className="mx-auto w-full max-w-xl px-4 py-5 sm:px-6 sm:py-8">
        <div className="mt-16 aspect-[4/3] w-full bg-[#1a1e24]" />
      </div>
    </div>
  ),
});
