import type { Metadata } from "next";
import { JocRarClient } from "@/components/JocRarClient";

export const metadata: Metadata = {
  title: "Rarisim · cel mai rar răspuns",
};

export default function PaginaRar() {
  return <JocRarClient />;
}
