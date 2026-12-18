
"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();

  const { session, profile, loading } = useAuth();

  const [activeSection, setActiveSection] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const isStylist = profile?.role === "stylist";
  const isLoggedIn = Boolean(session);

  // Automatically detect which homepage section is visible.
  useEffect(() => {
    if (pathname !== "/") {
      setActiveSection("");
      return;
    }

    const services = document.getElementById("services");
    const stylists = document.getElementById("stylists");

    const sections = [services, stylists].filter(Boolean);

    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              b.intersectionRatio - a.intersectionRatio
          );

        if (visibleSections.length > 0) {
          setActiveSection(visibleSections[0].target.id);
        }
      },
      {
        root: null,
        rootMargin: "-15% 0px -65% 0px",
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      }
    );

    sections.forEach((section) => observer.observe(section));

    // Set the correct section when the page initially loads.
    const hash = window.location.hash.replace("#", "");

    if (hash === "services" || hash === "stylists") {
      setActiveSection(hash);
    } else {
      const current = sections
        .filter((section) => {
          const rect = section.getBoundingClientRect();

          return (
            rect.top <= window.innerHeight * 0.5 &&
            rect.bottom > window.innerHeight * 0.2
          );
        })
        .sort(
          (a, b) =>
            Math.abs(a.getBoundingClientRect().top) -
            Math.abs(b.getBoundingClientRect().top)
        )[0];

      if (current) {
        setActiveSection(current.id);
      }
    }

    return () => observer.disconnect();
  }, [pathname]);

  const isSectionActive = (section) =>
    pathname === "/" && activeSection === section;

  const isBookingsActive =
    pathname.startsWith("/bookings") ||
    pathname.startsWith("/stylist");

  const navLinkClass = (active) =>
    `transition-colors duration-200 ${
      active
        ? "text-gold"
        : "text-white/80 hover:text-gold"
    }`;

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);

    const { error } = await supabase.auth.signOut();

    setSigningOut(false);

    if (error) {
      console.error("Sign out failed:", error.message);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-[#222222]">
      <nav className="mx-auto flex min-h-[88px] max-w-7xl items-center justify-between gap-6 px-5 md:px-8">

        {/* Brand */}
        <Link
          href="/"
          className="shrink-0 font-display text-3xl font-semibold tracking-wide text-gold transition duration-300 hover:text-gold-light md:text-4xl"
        >
          {SITE.name}
        </Link>

        {/* Navigation */}
        <div className="flex items-center gap-5 text-sm font-medium md:gap-8 md:text-base">

          {!isStylist && (
            <>
              <Link
                href="/#services"
                onClick={() => setActiveSection("services")}
                aria-current={
                  isSectionActive("services")
                    ? "location"
                    : undefined
                }
                className={navLinkClass(
                  isSectionActive("services")
                )}
              >
                Services
              </Link>

              <Link
                href="/#stylists"
                onClick={() => setActiveSection("stylists")}
                aria-current={
                  isSectionActive("stylists")
                    ? "location"
                    : undefined
                }
                className={navLinkClass(
                  isSectionActive("stylists")
                )}
              >
                Stylists
              </Link>
            </>
          )}

          {isLoggedIn && !loading && (
            <Link
              href={isStylist ? "/stylist" : "/bookings"}
              aria-current={
                isBookingsActive ? "page" : undefined
              }
              className={navLinkClass(isBookingsActive)}
            >
              {isStylist ? "My schedule" : "My bookings"}
            </Link>
          )}

          {!isStylist && (
            <Link
              href="/book"
              className="shrink-0 rounded-full bg-gold px-6 py-3 font-medium text-ink transition duration-200 hover:bg-gold-light md:px-8"
            >
              Book now
            </Link>
          )}

          {/* Account */}
          {isLoggedIn && !loading && (
            <>
              <span className="hidden text-white/60 lg:inline">
                Hi, {profile?.full_name || "there"}
              </span>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="shrink-0 rounded-full border border-white/30 px-5 py-3 text-white transition duration-200 hover:border-gold hover:text-gold disabled:cursor-not-allowed disabled:opacity-50 md:px-6"
              >
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </>
          )}

          {!isLoggedIn && !loading && (
            <Link
              href="/login"
              className="rounded-full border border-white/30 px-5 py-3 text-white transition duration-200 hover:border-gold hover:text-gold"
            >
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}

export default function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-50 min-h-[88px] w-full bg-[#222222]" />
      }
    >
      <NavbarContent />
    </Suspense>
  );
}
