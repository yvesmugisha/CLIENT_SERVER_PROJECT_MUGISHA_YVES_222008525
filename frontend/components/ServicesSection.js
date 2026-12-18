"use client";

import ServiceCard from "@/components/ServiceCard";
import { EmptyBox, ErrorBox, SkeletonGrid } from "@/components/States";
import { useApiData } from "@/lib/useApiData";

export default function ServicesSection() {
  const { status, data, error, reload } = useApiData("/services/");

  return (
    <section id="services" className="scroll-mt-20 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <h2 className="font-display text-3xl font-bold md:text-4xl">
          Our services
        </h2>
        <p className="mt-3 max-w-xl text-ink/70">
          Choose what you need. You pick a stylist and a time when you book.
        </p>

        <div className="mt-10">
          {status === "loading" && <SkeletonGrid />}
          {status === "error" && (
            <ErrorBox
              title="We couldn't load the services."
              message={error}
              onRetry={reload}
            />
          )}
          {status === "ready" && data.length === 0 && (
            <EmptyBox
              title="No services yet"
              message="New services will appear here soon."
            />
          )}
          {status === "ready" && data.length > 0 && (
            <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((service, i) => (
                <ServiceCard key={service.id} service={service} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
