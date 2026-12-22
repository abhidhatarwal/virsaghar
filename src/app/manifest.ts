import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VIRSA GHAR (ਵਿਰਸਾ ਘਰ)",
    short_name: "VIRSA GHAR",
    description:
      "A Legacy in Every Step — Premium Punjabi Juttis & Traditional Footwear from Bareta, Mansa, Punjab.",
    start_url: "/",
    display: "standalone",
    background_color: "#FBF7EC",
    theme_color: "#842632",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
