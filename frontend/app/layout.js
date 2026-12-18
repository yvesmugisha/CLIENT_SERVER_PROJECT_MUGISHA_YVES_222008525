import { Suspense } from "react";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";

import Navbar from "@/components/Navbar";
import { AuthProvider } from "@/components/AuthProvider";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
});

export const metadata = {
  title: "Ella Beauty | Book Your Next Appointment",
  description:
    "Discover beauty services, meet professional stylists, and book your next appointment with Ella Beauty.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${instrument.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <AuthProvider>
          <Suspense fallback={null}>
            <Navbar />
          </Suspense>

          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}