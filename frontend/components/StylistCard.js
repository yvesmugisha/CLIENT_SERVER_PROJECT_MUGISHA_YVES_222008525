import Link from "next/link";
import ImageSlot from "@/components/ImageSlot";

const TONES = ["gold", "charcoal", "ink"];

export default function StylistCard({ stylist, index }) {
  const initial = stylist.full_name?.trim()?.[0]?.toUpperCase();
  const firstName = stylist.full_name?.trim()?.split(" ")[0];

  return (
    <article className="group">
      <ImageSlot
        src={stylist.photo_url}
        alt={`Portrait of ${stylist.full_name}`}
        tone={TONES[index % TONES.length]}
        label={initial}
        className="aspect-[3/4] rounded-3xl"
      />
      <h3 className="mt-4 font-display text-xl font-bold text-white">
        {stylist.full_name}
      </h3>
      {stylist.specialty && (
        <p className="text-sm font-medium text-gold">{stylist.specialty}</p>
      )}
      {stylist.bio && (
        <p className="mt-2 text-sm text-white/70">{stylist.bio}</p>
      )}
      <Link
        href={`/book?stylist=${stylist.id}`}
        className="mt-4 inline-block rounded-full border border-gold px-5 py-2 text-sm font-medium text-gold transition hover:bg-gold hover:text-ink"
      >
        Book with {firstName}
      </Link>
    </article>
  );
}
