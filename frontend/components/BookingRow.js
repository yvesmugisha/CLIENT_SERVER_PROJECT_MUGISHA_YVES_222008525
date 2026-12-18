
import Link from "next/link";
import { formatKigaliDateTime } from "@/lib/dates";

const STATUS_CONFIG = {
  confirmed: {
    label: "Confirmed",
    className: "bg-gold/20 text-gold-deep",
    dateClassName: "bg-ink text-white",
  },
  completed: {
    label: "Completed",
    className: "bg-green-100 text-green-800",
    dateClassName: "bg-green-100 text-green-800",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-smoke text-ink/60",
    dateClassName: "bg-smoke text-ink/50",
  },
  cancellation_requested: {
    label: "Cancellation requested",
    className: "bg-orange-100 text-orange-800",
    dateClassName: "bg-orange-100 text-orange-800",
  },
};

export function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || "Unknown",
    className: "bg-smoke text-ink/60",
  };

  return (
    <span
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}

export default function BookingRow({
  booking,
  service,
  stylist,
  forStylist,
}) {
  const when = formatKigaliDateTime(booking.start_time);
  const status = STATUS_CONFIG[booking.status] || {};
  const inactive =
    booking.status === "cancelled" || booking.status === "completed";

  const who = forStylist
    ? `for ${booking.customer_name || "a customer"}`
    : stylist
    ? `with ${stylist.full_name}`
    : "";

  return (
    <Link
      href={`/bookings/${booking.id}`}
      className="flex items-center gap-4 rounded-2xl border border-ink/10 bg-white p-4 transition hover:border-ink"
    >
      <div
        className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl ${
          status.dateClassName || "bg-smoke text-ink/50"
        }`}
      >
        <span className="font-display text-2xl font-bold leading-none">
          {when.day}
        </span>
        <span className="mt-1 text-xs">{when.month}</span>
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`truncate font-display text-lg font-bold ${
            inactive ? "text-ink/50" : ""
          }`}
        >
          {service ? service.name : "Appointment"}
        </p>

        <p className="truncate text-sm text-ink/60">
          {who ? `${who}, ` : ""}
          {when.time}
        </p>
      </div>

      <StatusBadge status={booking.status} />
    </Link>
  );
}
