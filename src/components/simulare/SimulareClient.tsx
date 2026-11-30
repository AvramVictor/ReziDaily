"use client";

import dynamic from "next/dynamic";

export const SimulareClient = dynamic(() => import("./Simulare").then((m) => m.Simulare), {
  ssr: false,
  loading: () => <div className="flex-1 bg-[#101216]" />,
});
