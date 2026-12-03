import type { Metadata } from "next";
import { connection } from "next/server";
import { PublicBooking } from "@/components/public-booking";

export const metadata: Metadata = {
  metadataBase: new URL("https://igas-puce.vercel.app"),
  title: "Balneário Ígas | Agendamento",
  description: "Conheça o Balneário Ígas e solicite seu agendamento.",
  openGraph: {
    type: "website",
    url: "/cliente",
    siteName: "Balneário Ígas",
    title: "Balneário Ígas | Agendamento",
    description: "Conheça o Balneário Ígas e solicite seu agendamento.",
    images: [
      {
        url: "/igaslink.png",
        width: 1297,
        height: 1213,
        alt: "Balneário Ígas — Natureza e Conexão",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Balneário Ígas | Agendamento",
    description: "Conheça o Balneário Ígas e solicite seu agendamento.",
    images: ["/igaslink.png"],
  },
  manifest: "/cliente-manifest.webmanifest",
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
