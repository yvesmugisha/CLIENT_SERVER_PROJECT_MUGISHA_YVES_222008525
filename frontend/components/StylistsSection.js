"use client";

import StylistCard from "@/components/StylistCard";
import { EmptyBox, ErrorBox, SkeletonGrid } from "@/components/States";
import { useApiData } from "@/lib/useApiData";

export default function StylistsSection() {
  const { status, data, error, reload } = useApiData("/stylists/");

  return (
    <section
      id="stylists"
      className="dark-surface scroll-mt-20 bg-ink text-white"
    >
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <h2 className="font-display text-3xl font-bold md:text-4xl">
          Our stylists
        </h2>
        <p className="mt-3 max-w-xl text-white/70">
          Pick the person whose work you like. Each stylist has their own
          calendar.
        </p>

        <div className="mt-10">
          {status === "loading" && <SkeletonGrid count={3} portrait dark />}
          {status === "error" && (
            <ErrorBox
              title="We couldn't load the stylists."
              message={error}
              onRetry={reload}
              dark
            />
          )}
          {status === "ready" && data.length === 0 && (
            <EmptyBox
              title="No stylists yet"
              message="Our team will be listed here soon."
              dark
            />
          )}
          {status === "ready" && data.length > 0 && (
            <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((stylist, i) => (
                <StylistCard key={stylist.id} stylist={stylist} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
