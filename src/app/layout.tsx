import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://abstudio.pe"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "A&B Studio — Software Simple para Negocios que Crecen | Trujillo, Perú",
    template: "%s | A&B Studio",
  },
  description:
    "Herramientas digitales simples, móviles y en soles para pymes en Trujillo y todo el Perú, con soporte humano cercano por WhatsApp.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_PE",
    siteName: "A&B Studio",
    title: "A&B Studio — Software Simple para Pymes Peruanas",
    description:
      "Apps móviles, reservas, menús QR y webs comerciales con prueba piloto gratis y soporte directo por WhatsApp.",
  },
  twitter: {
    card: "summary_large_image",
    title: "A&B Studio — Software Simple para Pymes Peruanas",
    description:
      "Herramientas digitales móviles y accesibles con soporte real por WhatsApp.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "A&B Studio",
    url: SITE_URL,
    logo: `${SITE_URL}/assets/abstudio-logo.jpg`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Trujillo",
      addressRegion: "La Libertad",
      addressCountry: "PE",
    },
  };

  return (
    <html
      lang="es-PE"
      className={`${inter.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#090d16] text-[#f1f5f9]">
        <a
          href="#contenido-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-indigo-600 focus:text-white focus:text-xs focus:font-bold"
        >
          Ir al contenido principal
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
