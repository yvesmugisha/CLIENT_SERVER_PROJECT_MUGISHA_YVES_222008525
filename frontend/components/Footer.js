
import Link from "next/link";

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="bg-[#101010] text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 md:px-8">

        {/* Main Footer Content */}
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">

          {/* Brand */}
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="font-display text-3xl font-semibold tracking-wide text-gold transition hover:text-gold-light md:text-4xl"
            >
              Ella Beauty
            </Link>

            <p className="mt-4 max-w-md text-sm leading-7 text-white/60">
              Your beauty, our passion. Discover professional beauty
              services, meet talented stylists, and book your next
              appointment with ease.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-5 font-display text-lg font-bold text-gold">
              Quick Links
            </h3>

            <ul className="space-y-3 text-sm text-white/65">
              <li>
                <Link href="/" className="transition hover:text-gold">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#services" className="transition hover:text-gold">
                  Our Services
                </Link>
              </li>
              <li>
                <Link href="/#stylists" className="transition hover:text-gold">
                  Our Stylists
                </Link>
              </li>
              <li>
                <Link href="/book" className="transition hover:text-gold">
                  Book an Appointment
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition hover:text-gold">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h3 className="mb-5 font-display text-lg font-bold text-gold">
              Follow Us
            </h3>

            <div className="space-y-4">
              <a
                href="https://www.instagram.com/raila_neza/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Ella Beauty on Instagram"
                className="group flex items-center gap-3 text-sm text-white/70 transition hover:text-gold"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 text-gold transition group-hover:scale-110"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
                </svg>
                <span>@raila_neza</span>
              </a>

              <a
                href="https://www.tiktok.com/@ellabeauty"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Ella Beauty on TikTok"
                className="group flex items-center gap-3 text-sm text-white/70 transition hover:text-gold"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 text-gold transition group-hover:scale-110"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M19.6 7.1a6.5 6.5 0 0 1-4.1-1.5v8.1a6.2 6.2 0 1 1-6.2-6.2c.4 0 .8 0 1.2.1v3.4a2.9 2.9 0 1 0 1.7 2.7V2h3.4c.2 2.1 1.8 3.8 4 4.1v1Z" />
                </svg>
                <span>@ellabeauty</span>
              </a>
            </div>
          </div>
        </div>

        {/* Academic Project Information */}
        <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <h3 className="font-display text-lg font-bold text-gold">
            Academic Project Information
          </h3>

          <div className="mt-5 grid gap-4 text-sm text-white/65 sm:grid-cols-2">
            <p>
              <span className="text-white/90">Developed by:</span>{" "}
              MUGISHA Yves
            </p>

            <p>
              <span className="text-white/90">Registration Number:</span>{" "}
              222008525
            </p>
          </div>
        </div>

        {/* Centered Copyright */}
        <div className="mt-8 border-t border-white/10 pt-6 text-center">
          <p className="text-xs text-white/45">
            © {currentYear} Ella Beauty. All rights reserved.
          </p>
        </div>

      </div>
    </footer>
  );
}
