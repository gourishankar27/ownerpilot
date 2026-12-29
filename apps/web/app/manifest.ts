import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OwnerPilot",
    short_name: "OwnerPilot",
    description: "Know what to charge, and what you really made.",
    start_url: "/home",
    display: "standalone",
    background_color: "#def4ec",
    theme_color: "#0b6b5d",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
    ],
  };
}
