import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json(
    {
      id: "/reservar",
      name: "ÍGAS Clientes",
      short_name: "ÍGAS Clientes",
      description: "Agendamento e informações do Ígas Balneário.",
      start_url: "/reservar",
      scope: "/reservar",
      display: "standalone",
      background_color: "#0b0b24",
      theme_color: "#0b0b24",
      icons: [
        {
          src: "/igas-pwa-192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/igas-pwa-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "/igas-pwa-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    {
      headers: {
        "Cache-Control": "public, max-age=0, must-revalidate",
        "Content-Type": "application/manifest+json",
      },
    },
  );
}
