import Link from "next/link";
import ImageSlot from "@/components/ImageSlot";
import { formatDuration, formatPrice } from "@/lib/site";

const TONES = ["ink", "gold", "charcoal"];

export default function ServiceCard({ service, index }) {
  return (
    <article className="group">
      <ImageSlot
        src={service.image_url}
        alt={service.name}
        tone={TONES[index % TONES.length]}
        className="aspect-[4/3] rounded-3xl"
      />
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-xl font-bold">{service.name}</h3>
        <span className="shrink-0 font-display text-lg font-bold">
          {formatPrice(service.price)}
        </span>
      </div>
      {service.description && (
        <p className="mt-2 text-sm text-ink/70">{service.description}</p>
      )}
      <p className="mt-2 text-sm font-medium text-gold-deep">
        {formatDuration(service.duration_min)}
      </p>
      <Link
        href={`/book?service=${service.id}`}
        className="mt-4 inline-block rounded-full bg-ink px-5 py-2 text-sm font-medium text-white transition hover:bg-charcoal"
      >
        Book this service
      </Link>
    </article>
  );
}
