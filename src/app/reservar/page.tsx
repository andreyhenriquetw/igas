import type { Metadata } from "next";
import { connection } from "next/server";
import { PublicBooking } from "@/components/public-booking";

export const metadata: Metadata = {
  metadataBase: new URL("https://igas-puce.vercel.app"),
  title: "Ígas Balneário | Dias disponíveis e preços",
  description:
    "Conheça o Ígas Balneário! Confira os dias disponíveis, nossos preços e planeje sua visita.",
  openGraph: {
    type: "website",
    url: "/reservar",
    siteName: "Ígas Balneário",
    title: "Ígas Balneário | Dias disponíveis e preços",
    description:
      "Conheça o Ígas Balneário! Confira os dias disponíveis, nossos preços e planeje sua visita.",
    images: [
      {
        url: "/igaslink-og.jpg",
        width: 1200,
        height: 630,
        alt: "Ígas Balneário — Natureza e Conexão",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ígas Balneário | Dias disponíveis e preços",
    description:
      "Conheça o Ígas Balneário! Confira os dias disponíveis, nossos preços e planeje sua visita.",
    images: ["/igaslink-og.jpg"],
  },
  manifest: "/reservar-manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "ÍGAS Clientes",
    statusBarStyle: "default",
  },
};

export default async function ClientPage() {
  await connection();
  return <PublicBooking />;
}
