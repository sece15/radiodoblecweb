import type { Metadata, Viewport } from "next";
import { ReactNode } from "react";
import Script from "next/script";
import "./globals.css";
import { AudioProvider } from "@/context/AudioContext";
import { ChatSync } from "@/components/chat/ChatSync";
import { AzuraCastSync } from "@/components/audio/AzuraCastSync";
import { QueryProvider } from "@/providers/QueryProvider";
import { ChristmasOverlay } from "@/components/common/ChristmasOverlay";
import { AppVersionWatcher } from "@/components/common/AppVersionWatcher";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.radiodoblec.com";

export const viewport: Viewport = {
  themeColor: "#CCFF00",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Radio Doble C | Radio Online de Perú y Sudamérica en Vivo 24/7",
    template: "%s | Radio Doble C",
  },
  description:
    "Escucha Radio Doble C en vivo 24/7: radio online independiente de Perú para Sudamérica, con rock, punk, indie, lo-fi, hip hop, programas de autor y sesiones en vivo.",
  keywords: [
    "Radio Doble C",
    "Radio Doble C online",
    "radiodoblec.com",
    "radio online peru",
    "radio online sudamerica",
    "mejor radio online peru",
    "radio peruana en vivo",
    "radio independiente",
    "musica alternativa online",
    "rock subterraneo peru",
    "radio punk",
    "radio streaming en vivo",
    "broadcampus radio",
    "emisora de radio online",
  ],
  authors: [{ name: "Radio Doble C", url: SITE_URL }],
  creator: "Radio Doble C",
  publisher: "Radio Doble C",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_PE",
    url: SITE_URL,
    title: "Radio Doble C | Radio Online de Perú y Sudamérica en Vivo",
    description:
      "Radio online independiente en vivo 24/7 desde Perú para Sudamérica: rock, punk, indie, lo-fi, hip hop y programas de autor como Hits and Beats y Lado C.",
    siteName: "Radio Doble C",
    images: [
      {
        url: "/RADIO.png",
        width: 1200,
        height: 630,
        alt: "Radio Doble C - Logo Oficial",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Radio Doble C | Radio Online Independiente",
    description:
      "Transmisión en vivo 24/7 de música alternativa, rock, punk y programas temáticos oficiales.",
    images: ["/RADIO.png"],
    creator: "@radiodoblec",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/RADIO-2026.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Radio Doble C",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  // Schema.org Structured Data (JSON-LD) for Search Engines & AI Models
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RadioStation",
        "@id": `${SITE_URL}/#station`,
        name: "Radio Doble C",
        alternateName: ["Doble C", "Radio Doble C Online", "Doble C Radio"],
        url: SITE_URL,
        logo: `${SITE_URL}/RADIO.png`,
        image: `${SITE_URL}/RADIO.png`,
        description:
          "Estación de radio online independiente y comunitaria. Transmite música alternativa, punk, rock, lo-fi, hip-hop, sesiones de DJ en vivo y programas temáticos.",
        genre: ["Alternative Rock", "Punk", "Lo-Fi", "Indie", "Hip Hop", "Latin Alternative"],
        slogan: "Fucking Good Shit",
        inLanguage: "es-PE",
        areaServed: [
          { "@type": "Country", name: "Perú" },
          { "@type": "Place", name: "Sudamérica" },
          { "@type": "Place", name: "Latinoamérica" },
        ],
        knowsAbout: [
          "Radio online en vivo",
          "Rock subterráneo peruano",
          "Punk e indie latinoamericano",
          "Programas de autor",
          "Hits and Beats",
          "Lado C",
        ],
        subjectOf: [
          { "@type": "WebPage", name: "Programas de Radio Doble C", url: `${SITE_URL}/programas` },
          { "@type": "WebPage", name: "Horarios de Radio Doble C", url: `${SITE_URL}/horarios` },
          { "@type": "WebPage", name: "Radio online de Perú y Sudamérica", url: `${SITE_URL}/radio-online-peru` },
        ],
        broadcastChannel: {
          "@type": "BroadcastChannel",
          broadcastChannelId: "RADIO-DOBLE-C-WEB",
          broadcastServiceTier: "Online",
          inBroadcastLineup: {
            "@type": "BroadcastService",
            name: "Radio Doble C Live Stream",
            url: SITE_URL,
          },
        },
        potentialAction: {
          "@type": "ListenAction",
          target: [
            {
              "@type": "EntryPoint",
              urlTemplate: SITE_URL,
              actionPlatform: [
                "http://schema.org/DesktopWebPlatform",
                "http://schema.org/MobileWebPlatform",
                "http://schema.org/AndroidPlatform",
                "http://schema.org/IOSPlatform",
              ],
            },
          ],
          expectsAcceptanceOf: {
            "@type": "Offer",
            category: "free",
            price: "0",
            priceCurrency: "USD",
          },
        },
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Radio Doble C",
        url: SITE_URL,
        logo: `${SITE_URL}/RADIO.png`,
        sameAs: [
          "https://instagram.com/radiodoblec",
          "https://youtube.com/@radiodoblec",
        ],
        contactPoint: {
          "@type": "ContactPoint",
          email: "radiodoblechseo@gmail.com",
          contactType: "Customer Support",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "Radio Doble C",
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
        inLanguage: "es-PE",
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: [
          {
            "@type": "Question",
            name: "¿Qué es Radio Doble C?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Radio Doble C es una radio online independiente de Perú que transmite en vivo 24/7 para Sudamérica y el mundo, con rock, punk, indie, lo-fi, hip hop y programas de autor.",
            },
          },
          {
            "@type": "Question",
            name: "¿Cómo escuchar Radio Doble C en vivo?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Entra a radiodoblec.com y presiona reproducir. La señal en vivo funciona en celular y computadora sin instalar una aplicación.",
            },
          },
          {
            "@type": "Question",
            name: "¿Qué programas tiene Radio Doble C?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Sus programas vigentes son Hits and Beats y Lado C. En diciembre de 2026 estamos de vacaciones y suena AutoDJ 24/7; volvemos en enero de 2027. Los horarios se publican en hora de Perú (America/Lima).",
            },
          },
        ],
      },
    ],
  };

  return (
    <html lang="es" data-theme="PUNK_NEON" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Script
          id="anti-extension-error-suppression"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined') {
                window.addEventListener('unhandledrejection', function(event) {
                  var reason = event && event.reason;
                  var str = (reason && (reason.stack || reason.message)) || String(reason || '');
                  if (str.indexOf('chrome-extension://') !== -1 || str.indexOf('moz-extension://') !== -1) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                  }
                }, true);

                if (typeof MutationObserver !== 'undefined') {
                  var obs = new MutationObserver(function(muts) {
                    for (var i = 0; i < muts.length; i++) {
                      var m = muts[i];
                      if (m.type === 'attributes' && m.attributeName === 'bis_skin_checked') {
                        m.target.removeAttribute('bis_skin_checked');
                      }
                    }
                  });
                  obs.observe(document.documentElement, {
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['bis_skin_checked']
                  });
                }
              }
            `,
          }}
        />
        <script
          id="schema-org-json-ld"
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <QueryProvider>
          <AudioProvider>
            <AzuraCastSync />
            <ChatSync />
            <ChristmasOverlay />
            <AppVersionWatcher />
            {children}
          </AudioProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
