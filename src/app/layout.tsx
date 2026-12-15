import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F3D2E",
};

export const metadata: Metadata = {
  title: "Canasta Navideña 2027 | INEGO INDUSTRIAS — Plan de Ahorro en 11 Cuotas",
  description:
    "Asegura tu Canasta Navideña 2027 con INEGO INDUSTRIAS en 11 cómodas mensualidades de enero a noviembre. Combos familiares con pavo, pierna de chancho, lechón y pedidos corporativos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${playfair.variable} ${jakarta.variable}`}>
      <body className="antialiased bg-[#FAF8F5] text-[#1A2421] selection:bg-[#D4AF37]/30 selection:text-[#0F3D2E]">
        {children}
      </body>
    </html>
  );
}
