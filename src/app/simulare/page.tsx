import type { Metadata } from "next";
import { SimulareClient } from "@/components/simulare/SimulareClient";

export const metadata: Metadata = {
  title: "Rarisim · simulare",
  robots: { index: false },
};

export default function Pagina() {
  return <SimulareClient />;
}
