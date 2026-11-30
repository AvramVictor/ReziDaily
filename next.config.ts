import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // modul „cel mai rar răspuns” a fost la /rar; acum e pe pagina principală
  async redirects() {
    return [{ source: "/rar", destination: "/", permanent: true }];
  },
};

export default nextConfig;
