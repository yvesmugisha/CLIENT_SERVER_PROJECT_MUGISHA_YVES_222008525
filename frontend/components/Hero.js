import Link from "next/link";
import Pattern from "@/components/Pattern";
import { SITE } from "@/lib/site";

export default function Hero() {
  return (
    <section className="dark-surface relative isolate overflow-hidden bg-ink text-white">
      {/* Background photo, slowly zooming */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        {SITE.heroImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={SITE.heroImage}
            alt=""
            className="hero-zoom h-full w-full object-cover"
          />
        ) : (
          <Pattern tone="ink" />
        )}
        {/* Darkens the photo so the text stays readable */}
        <div className="absolute inset-0 bg-black/45 md:bg-black/15" />
        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              "linear-gradient(90deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.25) 100%)",
          }}
        />
      </div>

      <div className="mx-auto flex min-h-[85svh] max-w-6xl flex-col justify-center px-5 py-24">
        <h1
          className="hero-rise max-w-3xl font-display text-5xl font-bold leading-[1.02] md:text-7xl"
          style={{ animationDelay: "0.1s" }}
        >
          {SITE.tagline}
        </h1>
        <p
          className="hero-rise mt-6 max-w-lg text-lg text-white/80"
          style={{ animationDelay: "0.3s" }}
        >
          {SITE.intro}
        </p>
        <div
          className="hero-rise mt-9 flex flex-wrap gap-3"
          style={{ animationDelay: "0.5s" }}
        >
          <Link
            href="/book"
            className="rounded-full bg-gold px-7 py-3.5 font-medium text-ink transition hover:bg-gold-light"
          >
            Book an appointment
          </Link>
          <a
            href="#services"
            className="rounded-full border border-white/40 px-7 py-3.5 font-medium text-white transition hover:bg-white/10"
          >
            See our services
          </a>
        </div>
      </div>
    </section>
  );
}
