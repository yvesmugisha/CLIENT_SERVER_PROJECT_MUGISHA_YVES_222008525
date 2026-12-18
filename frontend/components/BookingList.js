

"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import BookingRow from "@/components/BookingRow";
import Pagination from "@/components/Pagination";
import RequireLogin from "@/components/RequireLogin";
import { ErrorBox } from "@/components/States";
import { useApiData } from "@/lib/useApiData";

const PAGE_SIZE = 5;

export default function BookingList() {
  return (
    <RequireLogin
      returnTo="/bookings"
      message="Sign in to see your bookings."
    >
      <Bookings />
    </RequireLogin>
  );
}

function Bookings() {
  const { profile } = useAuth();

  const [view, setView] = useState("upcoming");
  const [page, setPage] = useState(1);

  const filter = view === "upcoming" ? "&upcoming=1" : "";

  const bookings = useApiData(
    `/bookings/?page=${page}&page_size=${PAGE_SIZE}${filter}`,
    { auth: true }
  );

  const services = useApiData("/services/");
  const stylists = useApiData("/stylists/");

  // Support both paginated and non-paginated Django responses.
  const isPaginated =
    bookings.data !== null &&
    !Array.isArray(bookings.data) &&
    Array.isArray(bookings.data?.results);

  const allBookings = Array.isArray(bookings.data)
    ? bookings.data
    : Array.isArray(bookings.data?.results)
    ? bookings.data.results
    : [];

  const count = isPaginated
    ? bookings.data.count ?? allBookings.length
    : allBookings.length;

  // If Django returns a normal array, paginate it on the frontend.
  const displayedBookings = isPaginated
    ? allBookings
    : allBookings.slice(
        (page - 1) * PAGE_SIZE,
        page * PAGE_SIZE
      );

  const serviceList = Array.isArray(services.data)
    ? services.data
    : services.data?.results ?? [];

  const stylistList = Array.isArray(stylists.data)
    ? stylists.data
    : stylists.data?.results ?? [];

  const serviceById = Object.fromEntries(
    serviceList.map((service) => [service.id, service])
  );

  const stylistById = Object.fromEntries(
    stylistList.map((stylist) => [stylist.id, stylist])
  );

  const hasPrevious = isPaginated
    ? Boolean(bookings.data.previous)
    : page > 1;

  const hasNext = isPaginated
    ? Boolean(bookings.data.next)
    : page * PAGE_SIZE < count;

  function changeView(nextView) {
    setView(nextView);
    setPage(1);
  }

  function previousPage() {
    setPage((current) => Math.max(1, current - 1));
  }

  function nextPage() {
    setPage((current) =>
      hasNext ? current + 1 : current
    );
  }

  const tab = (name, label) => (
    <button
      type="button"
      onClick={() => changeView(name)}
      aria-pressed={view === name}
      className={`rounded-full px-5 py-2 text-sm font-medium transition ${
        view === name
          ? "bg-ink text-white"
          : "text-ink/70 hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-bold">
          My bookings
        </h1>

        <Link
          href="/book"
          className="rounded-full bg-gold px-6 py-3 font-medium text-ink transition hover:bg-gold-light"
        >
          Book an appointment
        </Link>
      </div>

      <div className="mt-8 inline-flex rounded-full bg-smoke p-1">
        {tab("upcoming", "Upcoming")}
        {tab("all", "All")}
      </div>

      <div className="mt-6">
        {bookings.status === "loading" && (
          <div className="space-y-3" aria-busy="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-2xl bg-smoke"
              />
            ))}
          </div>
        )}

        {bookings.status === "error" && (
          <ErrorBox
            title="We couldn’t load your bookings."
            message={bookings.error}
            onRetry={bookings.reload}
          />
        )}

        {bookings.status === "ready" && count === 0 && (
          <div className="rounded-2xl border border-dashed border-ink/25 p-10 text-center">
            <p className="font-display text-xl font-bold">
              {view === "upcoming"
                ? "No upcoming bookings"
                : "No bookings yet"}
            </p>

            <p className="mt-2 text-ink/70">
              When you book an appointment, it will show up here.
            </p>

            <Link
              href="/book"
              className="mt-6 inline-block rounded-full bg-ink px-6 py-3 font-medium text-white transition hover:bg-charcoal"
            >
              Book an appointment
            </Link>
          </div>
        )}

        {bookings.status === "ready" && count > 0 && (
          <>
            <div className="space-y-3">
              {displayedBookings.map((booking) => (
                <BookingRow
                  key={booking.id}
                  booking={booking}
                  service={serviceById[booking.service]}
                  stylist={stylistById[booking.stylist]}
                  forStylist={profile?.role === "stylist"}
                />
              ))}
            </div>

            {displayedBookings.length === 0 && (
              <div className="rounded-2xl border border-dashed border-ink/25 p-8 text-center">
                <p className="text-ink/70">
                  No bookings found on this page.
                </p>
              </div>
            )}

            <Pagination
              page={page}
              count={count}
              pageSize={PAGE_SIZE}
              hasPrevious={hasPrevious}
              hasNext={hasNext}
              onPrevious={previousPage}
              onNext={nextPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
