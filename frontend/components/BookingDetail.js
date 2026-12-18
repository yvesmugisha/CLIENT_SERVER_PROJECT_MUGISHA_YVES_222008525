"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ImageSlot from "@/components/ImageSlot";
import { useAuth } from "@/components/AuthProvider";
import RequireLogin from "@/components/RequireLogin";
import { ErrorBox } from "@/components/States";
import { api } from "@/lib/api";
import { formatKigaliDateTime } from "@/lib/dates";
import { formatDuration, formatPrice } from "@/lib/site";
import { useApiData } from "@/lib/useApiData";

export default function BookingDetail() {
  const { id } = useParams();
  return (
    <RequireLogin
      returnTo={`/bookings/${id}`}
      message="Sign in to see this booking."
    >
      <Detail id={id} />
    </RequireLogin>
  );
}

function Detail({ id }) {
  const { profile } = useAuth();
  const booking = useApiData(`/bookings/${id}/`, { auth: true });
  const services = useApiData("/services/");
  const stylists = useApiData("/stylists/");
  const [cancel, setCancel] = useState({
    confirming: false,
    busy: false,
    error: "",
  });

  async function confirmCancel() {
    setCancel({ confirming: true, busy: true, error: "" });
    try {
      await api(`/bookings/${id}/`, { method: "DELETE", auth: true });
      setCancel({ confirming: false, busy: false, error: "" });
      booking.reload();
    } catch (err) {
      setCancel({ confirming: true, busy: false, error: err.message });
    }
  }

  const back = (
    <Link
      href={profile?.role === "stylist" ? "/stylist" : "/bookings"}
      className="text-sm font-medium underline decoration-gold decoration-2 underline-offset-4"
    >
      {profile?.role === "stylist" ? "Back to my schedule" : "Back to my bookings"}
    </Link>
  );

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
      {back}

      <div className="mt-8">
        {booking.status === "loading" && (
          <div aria-busy="true">
            <div className="aspect-[16/9] animate-pulse rounded-3xl bg-smoke" />
            <div className="mt-6 h-9 w-2/3 animate-pulse rounded bg-smoke" />
            <div className="mt-4 h-24 animate-pulse rounded-2xl bg-smoke" />
          </div>
        )}

        {booking.status === "error" && booking.errorStatus === 404 && (
          <div className="rounded-2xl border border-dashed border-ink/25 p-10 text-center">
            <p className="font-display text-xl font-bold">
              We couldn’t find that booking
            </p>
            <p className="mt-2 text-ink/70">
              It may belong to another account, or it may no longer exist.
            </p>
          </div>
        )}

        {booking.status === "error" && booking.errorStatus !== 404 && (
          <ErrorBox
            title="We couldn’t load this booking."
            message={booking.error}
            onRetry={booking.reload}
          />
        )}

        {booking.status === "ready" &&
          (() => {
            const b = booking.data;
            const service = services.data?.find((s) => s.id === b.service);
            const stylist = stylists.data?.find((s) => s.id === b.stylist);
            const when = formatKigaliDateTime(b.start_time);
            const confirmed = b.status === "confirmed";

            return (
              <>
                <ImageSlot
                  src={service?.image_url}
                  alt={service?.name ?? "Appointment"}
                  tone="ink"
                  className="aspect-[16/9] rounded-3xl"
                />

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-4xl font-bold">
                    {service ? service.name : "Appointment"}
                  </h1>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      confirmed
                        ? "bg-gold/20 text-gold-deep"
                        : "bg-smoke text-ink/60"
                    }`}
                  >
                    {confirmed ? "Confirmed" : "Cancelled"}
                  </span>
                </div>

                <dl className="mt-6 grid gap-5 rounded-2xl border border-ink/10 p-6 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm text-ink/60">Date</dt>
                    <dd className="mt-1 font-medium">{when.date}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-ink/60">Time</dt>
                    <dd className="mt-1 font-medium">{when.time}</dd>
                  </div>
                  {profile?.role === "stylist" && (
                    <div>
                      <dt className="text-sm text-ink/60">Customer</dt>
                      <dd className="mt-1 font-medium">
                        {b.customer_name || "Customer"}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-sm text-ink/60">Stylist</dt>
                    <dd className="mt-1 font-medium">
                      {stylist ? stylist.full_name : "Your stylist"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-ink/60">Duration</dt>
                    <dd className="mt-1 font-medium">
                      {service ? formatDuration(service.duration_min) : "..."}
                    </dd>
                  </div>
                  {service && (
                    <div>
                      <dt className="text-sm text-ink/60">Price</dt>
                      <dd className="mt-1 font-medium">
                        {formatPrice(service.price)}
                      </dd>
                    </div>
                  )}
                </dl>

                {confirmed && !cancel.confirming && (
                  <button
                    onClick={() =>
                      setCancel({ confirming: true, busy: false, error: "" })
                    }
                    className="mt-6 rounded-full border border-ink/25 px-6 py-3 font-medium transition hover:bg-smoke"
                  >
                    Cancel this booking
                  </button>
                )}

                {confirmed && cancel.confirming && (
                  <div className="mt-6 rounded-2xl bg-smoke p-6">
                    <p className="font-medium">Cancel this booking?</p>
                    <p className="mt-1 text-sm text-ink/70">
                      The time becomes free for other customers.
                    </p>
                    {cancel.error && (
                      <p
                        role="alert"
                        className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800"
                      >
                        {cancel.error}
                      </p>
                    )}
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        onClick={confirmCancel}
                        disabled={cancel.busy}
                        className="rounded-full bg-ink px-6 py-3 font-medium text-white transition hover:bg-charcoal disabled:opacity-60"
                      >
                        {cancel.busy ? "Cancelling..." : "Yes, cancel it"}
                      </button>
                      <button
                        onClick={() =>
                          setCancel({
                            confirming: false,
                            busy: false,
                            error: "",
                          })
                        }
                        disabled={cancel.busy}
                        className="rounded-full border border-ink/25 px-6 py-3 font-medium transition hover:bg-white"
                      >
                        Keep it
                      </button>
                    </div>
                  </div>
                )}

                {!confirmed && (
                  <div className="mt-6">
                    <Link
                      href="/book"
                      className="inline-block rounded-full bg-gold px-6 py-3 font-medium text-ink transition hover:bg-gold-light"
                    >
                      Book a new appointment
                    </Link>
                  </div>
                )}
              </>
            );
          })()}
      </div>
    </div>
  );
}
