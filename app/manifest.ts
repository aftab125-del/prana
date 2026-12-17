import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Prana Health Locker",
    short_name: "Prana",
    description:
      "Patient-Controlled Interoperable ABDM Health Locker with Zero-Knowledge Proofs",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#14532D",
    icons: [
      {
        src: "/icons/prana-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
