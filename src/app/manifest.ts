import type { MetadataRoute } from "next";

// Pus pe ecranul de start al telefonului, jocul se deschide fără bara
// browserului.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rarisim · tura de gardă",
    short_name: "Rarisim",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#101216",
    theme_color: "#101216",
  };
}
