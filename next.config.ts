import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@libsql/client", "@libsql/client/http"],
  // Phone-on-LAN opens http(s)://192.168… — Next blocks /_next/* from that
  // host unless listed, so client JS never loads and clicks do nothing.
  // Patterns are hostname wildcards (not CIDR); see csrf-protection matcher.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
};

export default nextConfig;
