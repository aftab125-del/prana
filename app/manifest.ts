import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Prana Health Locker",
    short_name: "Prana",
    description:
      "Patient-Controlled Interoperable ABDM Health Locker with Zero-Knowledge Proofs",
    start_url: "/",
    display: "standalone",
    background_color: "#E3F2FD",
    theme_color: "#0D47A1",
    icons: [
      {
        src: "/icons/prana-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
