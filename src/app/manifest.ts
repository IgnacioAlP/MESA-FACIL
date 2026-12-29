import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mesa Fácil by Bravium",
    short_name: "Mesa Fácil",
    description: "Menú digital, pedidos y atención en mesa.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f5ef",
    theme_color: "#20251f",
    icons: [{ src: "/bravium-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
