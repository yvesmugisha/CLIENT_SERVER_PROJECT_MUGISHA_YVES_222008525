"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import BookingRow from "@/components/BookingRow";
import Pagination from "@/components/Pagination";
import RequireRole from "@/components/RequireRole";
import { EmptyBox, ErrorBox } from "@/components/States";
import { useApiData } from "@/lib/useApiData";

const PAGE_SIZE = 5;

export default function StylistDashboard() {
  return (
    <RequireRole
      role="stylist"
      returnTo="/stylist"
      signInMessage="Sign in to see your schedule."
      wrongRoleTitle="This page is for stylists"
      wrongRoleMessage="Your account is a customer account. Your bookings are under My bookings."
    >
      <Dashboard />
    </RequireRole>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10">
      <p className="text-sm text-white/60">{label}</p>
      <p className="mt-2 font-display text-4xl font-bold text-gold">{value}</p>
    </div>
  );
}

function HoursChart({ rows }) {
  const max = Math.max(...rows.map((r) => r.bookings));
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.hour} className="flex items-center gap-3 text-sm">
          <span className="w-12 shrink-0 text-ink/70">{row.hour}</span>
          <div className="h-3 flex-1 rounded-full bg-white">
            <div
              className="h-3 rounded-full bg-gold"
              style={{ width: `${(row.bookings / max) * 100}%` }}
            />
          </div>
          <span className="w-6 text-right font-medium">{row.bookings}</span>
        </li>
      ))}
    </ul>
  );
}

function Dashboard() {
  const { profile } = useAuth();
  const [page, setPage] = useState(1);

  const upcoming = useApiData(
  `/bookings/?upcoming=1&page=${page}&page_size=${PAGE_SIZE}`,
  {
    auth: true,
    refreshInterval: 15000,
  }
);
  const hours = useApiData("/analytics/busiest-hours/", { auth: true });
  const services = useApiData("/services/");

  const serviceById = Object.fromEntries(
    (services.data ?? []).map((s) => [s.id, s])
  );
  const firstName = profile.full_name.trim().split(" ")[0];
  const rows = hours.data?.busiest_hours ?? [];
  const count = upcoming.data?.count ?? 0;

  return (
    <>
      <section className="dark-surface bg-ink text-white">
        <div className="mx-auto max-w-6xl px-5 py-12 md:py-16">
          <h1 className="font-display text-4xl font-bold md:text-5xl">
            Hello, {firstName}
          </h1>
          <p className="mt-3 text-white/70">
            Your appointments and the hours your customers prefer.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <Stat
              label="Upcoming appointments"
              value={upcoming.status === "ready" ? count : "..."}
            />
            <Stat
              label="Busiest hour"
              value={
                hours.status === "ready"
                  ? rows[0]?.hour ?? "No data yet"
                  : "..."
              }
            />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_22rem] md:py-16">
        <section className="min-w-0">
          <h2 className="font-display text-2xl font-bold">
            Upcoming appointments
          </h2>

          <div className="mt-6">
            {upcoming.status === "loading" && (
              <div className="space-y-3" aria-busy="true">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-2xl bg-smoke"
                  />
                ))}
              </div>
            )}

            {upcoming.status === "error" && (
              <ErrorBox
                title="We couldn’t load your appointments."
                message={upcoming.error}
                onRetry={upcoming.reload}
              />
            )}

            {upcoming.status === "ready" && count === 0 && (
              <EmptyBox
                title="No upcoming appointments"
                message="New bookings from customers will appear here."
              />
            )}

            {upcoming.status === "ready" && count > 0 && (
              <>
                <div className="space-y-3">
                  {upcoming.data.results.map((b) => (
                    <BookingRow
                      key={b.id}
                      booking={b}
                      service={serviceById[b.service]}
                      forStylist
                    />
                  ))}
                </div>
                <Pagination
                  page={page}
                  count={count}
                  pageSize={PAGE_SIZE}
                  hasPrevious={Boolean(upcoming.data.previous)}
                  hasNext={Boolean(upcoming.data.next)}
                  onPrevious={() => setPage((p) => p - 1)}
                  onNext={() => setPage((p) => p + 1)}
                />
              </>
            )}
          </div>
        </section>

        <aside className="self-start rounded-3xl bg-smoke p-6">
          <h2 className="font-display text-xl font-bold">Busiest hours</h2>
          <p className="mt-1 text-sm text-ink/70">
            Confirmed bookings by start time, most popular first.
          </p>

          <div className="mt-6">
            {hours.status === "loading" && (
              <div className="space-y-3" aria-busy="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-4 animate-pulse rounded bg-white" />
                ))}
              </div>
            )}
            {hours.status === "error" && (
              <ErrorBox
                title="We couldn’t load the chart."
                message={hours.error}
                onRetry={hours.reload}
              />
            )}
            {hours.status === "ready" && rows.length === 0 && (
              <p className="text-sm text-ink/70">
                No bookings yet, so there is nothing to chart.
              </p>
            )}
            {hours.status === "ready" && rows.length > 0 && (
              <HoursChart rows={rows.slice(0, 6)} />
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
