
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";

import { useAuth } from "@/components/AuthProvider";
import { EmptyBox, ErrorBox } from "@/components/States";
import { api } from "@/lib/api";
import { formatLongDate, nextDays } from "@/lib/dates";
import { formatDuration, formatPrice } from "@/lib/site";
import { useApiData } from "@/lib/useApiData";


const option = (selected) =>
  `w-full rounded-2xl border p-4 text-left transition ${
    selected
      ? "border-ink bg-ink text-white"
      : "border-ink/15 bg-white hover:border-ink"
  }`;


function RowSkeleton({ count = 4 }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-20 animate-pulse rounded-2xl bg-smoke"
        />
      ))}
    </div>
  );
}


function Step({ number, title, children }) {
  return (
    <section>
      <h2 className="font-display text-xl font-bold">
        {number}. {title}
      </h2>

      <div className="mt-4">
        {children}
      </div>
    </section>
  );
}


function Avatar({ stylist, selected }) {
  if (stylist.photo_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={stylist.photo_url}
        alt=""
        className="h-12 w-12 shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <span
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-xl font-bold ${
        selected ? "bg-gold text-ink" : "bg-ink text-gold"
      }`}
    >
      {stylist.full_name?.trim()?.[0]?.toUpperCase()}
    </span>
  );
}


function SummaryRow({ label, value }) {
  return (
    <div>
      <dt className="text-white/60">{label}</dt>

      <dd className="mt-0.5 font-medium">
        {value || (
          <span className="text-white/40">
            Not chosen yet
          </span>
        )}
      </dd>
    </div>
  );
}


function formatExpiry(value) {
  if (!value) return "10 minutes";

  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Kigali",
  });
}


export default function BookingFlow() {
  const params = useSearchParams(); const router = useRouter();
  const { profile } = useAuth();

  const [serviceId, setServiceId] = useState(
    () => Number(params.get("service")) || null
  );

  const [stylistId, setStylistId] = useState(
    () => params.get("stylist") || null
  );

  const [days, setDays] = useState([]);
  const [date, setDate] = useState(null);
  const [slot, setSlot] = useState(null);

  const [paymentMethod, setPaymentMethod] = useState("mtn_momo");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [paymentData, setPaymentData] = useState(null);

  const [submit, setSubmit] = useState({
    status: "idle",
    error: "",
  });


  // Load services.
  const services = useApiData("/services/");


  // Load stylists according to the selected service.
  const stylists = useApiData(
    serviceId
      ? `/stylists/?service=${serviceId}`
      : "/stylists/"
  );


  const service =
    services.data?.find(
      (s) => Number(s.id) === Number(serviceId)
    ) ?? null;


  const stylist =
    stylists.data?.find(
      (s) => String(s.id) === String(stylistId)
    ) ?? null;


  // Clear an ineligible preselected stylist.
  useEffect(() => {
    if (
      serviceId &&
      stylistId &&
      stylists.status === "ready" &&
      !stylists.data.some(
        (s) => String(s.id) === String(stylistId)
      )
    ) {
      setStylistId(null);
      setSlot(null);
    }
  }, [
    serviceId,
    stylistId,
    stylists.status,
    stylists.data,
  ]);


  // Load available slots.
  const canLoadSlots = Boolean(
    service && stylist && date
  );

  const slots = useApiData(
    canLoadSlots
      ? `/slots/?stylist=${stylist.id}&service=${service.id}&date=${date}`
      : null,
    { enabled: canLoadSlots }
  );


  // Build available dates.
  useEffect(() => {
    const list = nextDays(14);

    setDays(list);

    if (list.length > 0) {
      setDate(list[0].value);
    }
  }, []);


  // Select service.
  function chooseService(id) {
    if (Number(id) !== Number(serviceId)) {
      setServiceId(id);
      setStylistId(null);
      setSlot(null);
    }

    setSubmit({ status: "idle", error: "" });
  }


  // Select stylist.
  function chooseStylist(id) {
    setStylistId(id);
    setSlot(null);

    setSubmit({ status: "idle", error: "" });
  }


  // Select date.
  function chooseDate(value) {
    setDate(value);
    setSlot(null);

    setSubmit({ status: "idle", error: "" });
  }


  // Create a pending booking and payment attempt.
  async function confirm() {
    if (!service || !stylist || !date || !slot) {
      return;
    }

    if (!phoneNumber.trim()) {
      setSubmit({
        status: "error",
        error: "Please enter your mobile money phone number.",
      });
      return;
    }

    setSubmit({
      status: "submitting",
      error: "",
    });

    try {
      const result = await api("/bookings/", {
        method: "POST",
        auth: true,
        body: {
          stylist: stylist.id,
          service: service.id,
          start_time: slot.start,
          payment_method: paymentMethod,
          phone_number: phoneNumber.trim(),
        },
      });

      setPaymentData(result);

      setSubmit({
        status: "payment",
        error: "",
      });

    } catch (err) {
      let message = err.message;

      if (err.status === 401) {
        message =
          "Your session has expired. Please sign in again.";
      }

      if (err.status === 403) {
        message =
          "Stylist accounts can’t make bookings. Please sign in with a customer account.";
      }

      if (err.status === 400) {
        setSlot(null);
        slots.reload();

        message =
          err.message ||
          "Please check your booking details and try again.";
      }

      if (err.status === 409) {
        setSlot(null);
        slots.reload();

        message =
          "Sorry, this time slot is no longer available. Please choose another time.";
      }

      setSubmit({
        status: "error",
        error: message,
      });
    }
  }


  // Simulate a payment result.
  async function simulatePayment(outcome) {
    if (!paymentData?.payment?.id) return;

    setSubmit({
      status: "processing",
      error: "",
    });

    try {
      await api(
        `/payments/${paymentData.payment.id}/simulate/`,
        {
          method: "POST",
          auth: true,
          body: { outcome },
        }
      );

      if (outcome === "successful") {
        setSubmit({
          status: "done",
          error: "",
        });
      } else {
        setPaymentData((previous) => ({
          ...previous,
          payment: {
            ...previous.payment,
            status: "failed",
          },
        }));

        setSubmit({
          status: "payment_failed",
          error: "",
        });
      }

    } catch (err) {
      setSubmit({
        status: "payment",
        error: err.message ||
          "We couldn't process the payment result. Please try again.",
      });
    }
  }


  // Retry with a new payment attempt.
  async function retryPayment() {
    if (!paymentData?.booking?.id) return;

    setSubmit({
      status: "retrying",
      error: "",
    });

    try {
      const result = await api(
        `/bookings/${paymentData.booking.id}/payments/`,
        {
          method: "POST",
          auth: true,
          body: {
            payment_method: paymentMethod,
            phone_number: phoneNumber.trim(),
          },
        }
      );

      setPaymentData(result);

      setSubmit({
        status: "payment",
        error: "",
      });

    } catch (err) {
      setSubmit({
        status: "payment_failed",
        error: err.message ||
          "We couldn't start another payment attempt.",
      });
    }
  }


  // Start another booking.
  function bookAnother() {
    setServiceId(null);
    setStylistId(null);
    setSlot(null);

    setPaymentData(null);
    setPaymentMethod("mtn_momo");
    setPhoneNumber("");

    setSubmit({
      status: "idle",
      error: "",
    });

    slots.reload();
  }


  const totalAmount = Number(
    paymentData?.payment?.total_amount ?? service?.price ?? 0
  );

  const depositAmount = Number(
    paymentData?.payment?.amount ?? Math.round(totalAmount * 0.3)
  );

  const balanceAmount = Number(
    paymentData?.payment?.balance_amount ??
    totalAmount - depositAmount
  );


  // Stylist accounts cannot book.
  if (profile?.role === "stylist") {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">
          Stylist accounts can’t book
        </h1>

        <p className="mt-3 text-ink/70">
          Bookings are made by customers. Your appointments are on your
          schedule.
        </p>

        <Link
          href="/stylist"
          className="mt-8 inline-block rounded-full bg-gold px-7 py-3 font-medium text-ink transition hover:bg-gold-light"
        >
          Go to my schedule
        </Link>
      </div>
    );
  }


  // Successful payment screen.
  if (submit.status === "done") {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <div className="hero-rise mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold text-ink">
          <svg
            viewBox="0 0 24 24"
            className="h-8 w-8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>

        <h1
          className="hero-rise mt-6 font-display text-4xl font-bold"
          style={{ animationDelay: "0.15s" }}
        >
          Your booking is confirmed!
        </h1>

        <p
          className="hero-rise mt-3 text-lg text-ink/70"
          style={{ animationDelay: "0.3s" }}
        >
          {service?.name} with {stylist?.full_name}
          <br />
          {date && formatLongDate(date)}
          {slot && ` at ${slot.label}`}
        </p>

        <div className="mx-auto mt-8 max-w-sm rounded-2xl bg-smoke p-5 text-left">
          <div className="flex justify-between gap-4">
            <span className="text-ink/60">Deposit paid</span>
            <strong>{formatPrice(depositAmount)}</strong>
          </div>

          <div className="mt-3 flex justify-between gap-4">
            <span className="text-ink/60">Remaining balance</span>
            <strong>{formatPrice(balanceAmount)}</strong>
          </div>

          <div className="mt-3 flex justify-between gap-4 border-t border-ink/10 pt-3">
            <span className="text-ink/60">Total service price</span>
            <strong>{formatPrice(totalAmount)}</strong>
          </div>
        </div>

        <p className="mt-4 text-xs text-ink/50">
          Development simulation: no real money was collected.
        </p>

        <div className="hero-rise mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/bookings"
            className="rounded-full bg-gold px-7 py-3 font-medium text-ink transition hover:bg-gold-light"
          >
            View my bookings
          </Link>

          <button
            onClick={bookAnother}
            className="rounded-full border border-ink/25 px-7 py-3 font-medium transition hover:bg-smoke"
          >
            Book another
          </button>
        </div>
      </div>
    );
  }


  // Payment screen.
  if (
    submit.status === "payment" ||
    submit.status === "processing" ||
    submit.status === "retrying" ||
    submit.status === "payment_failed"
  ) {
    const isProcessing =
      submit.status === "processing" ||
      submit.status === "retrying";

    const failed =
      submit.status === "payment_failed";

    return (
      <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
        <h1 className="font-display text-4xl font-bold">
          Complete your payment
        </h1>

        <p className="mt-3 text-ink/70">
          Pay a 30% advance deposit to confirm your appointment.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">

          <div className="space-y-7">

            <section className="rounded-3xl border border-ink/10 p-6">
              <h2 className="font-display text-xl font-bold">
                Payment summary
              </h2>

              <div className="mt-5 space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-ink/60">Service</span>
                  <strong>{service?.name}</strong>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-ink/60">Stylist</span>
                  <strong>{stylist?.full_name}</strong>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-ink/60">Appointment</span>
                  <strong className="text-right">
                    {date && formatLongDate(date)}
                    {slot && `, ${slot.label}`}
                  </strong>
                </div>
              </div>
            </section>


            <section className="rounded-3xl border border-ink/10 p-6">
              <h2 className="font-display text-xl font-bold">
                Choose payment method
              </h2>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setPaymentMethod("mtn_momo")}
                  className={option(paymentMethod === "mtn_momo")}
                >
                  <span className="block font-bold">
                    MTN MoMo
                  </span>

                  <span className={`mt-1 block text-sm ${
                    paymentMethod === "mtn_momo"
                      ? "text-white/70"
                      : "text-ink/60"
                  }`}>
                    MTN Mobile Money
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setPaymentMethod("airtel_money")}
                  className={option(paymentMethod === "airtel_money")}
                >
                  <span className="block font-bold">
                    Airtel Money
                  </span>

                  <span className={`mt-1 block text-sm ${
                    paymentMethod === "airtel_money"
                      ? "text-white/70"
                      : "text-ink/60"
                  }`}>
                    Airtel Mobile Money
                  </span>
                </button>

              </div>

              <label
                htmlFor="payment-phone"
                className="mt-6 block text-sm font-medium"
              >
                Mobile money phone number
              </label>

              <input
                id="payment-phone"
                type="tel"
                value={phoneNumber}
                disabled={isProcessing}
                onChange={(event) =>
                  setPhoneNumber(event.target.value)
                }
                placeholder="e.g. 0780000000"
                className="mt-2 w-full rounded-xl border border-ink/15 px-4 py-3 outline-none transition focus:border-ink"
              />

              <p className="mt-2 text-xs text-ink/50">
                Enter the number registered with your selected
                mobile money provider.
              </p>
            </section>


            {failed && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-5"
              >
                <h3 className="font-bold text-red-800">
                  Payment unsuccessful
                </h3>

                <p className="mt-1 text-sm text-red-700">
                  Your booking has not been confirmed. You can
                  try again using the same or another payment method.
                </p>
              </div>
            )}

            {submit.error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {submit.error}
              </p>
            )}

          </div>


          {/* DEPOSIT SUMMARY */}

          <aside className="dark-surface self-start rounded-3xl bg-ink p-6 text-white">

            <h2 className="font-display text-xl font-bold">
              Payment breakdown
            </h2>

            <div className="mt-6 space-y-4 text-sm">

              <div className="flex justify-between gap-3">
                <span className="text-white/60">
                  Total service price
                </span>

                <strong>{formatPrice(totalAmount)}</strong>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-white/60">
                  Deposit (30%)
                </span>

                <strong className="text-gold">
                  {formatPrice(depositAmount)}
                </strong>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-white/60">
                  Balance (70%)
                </span>

                <strong>{formatPrice(balanceAmount)}</strong>
              </div>

            </div>

            <div className="mt-6 border-t border-white/15 pt-5">
              <p className="text-sm text-white/60">
                Amount payable now
              </p>

              <p className="mt-1 font-display text-3xl font-bold text-gold">
                {formatPrice(depositAmount)}
              </p>
            </div>

            <p className="mt-5 rounded-xl bg-white/10 p-3 text-xs leading-relaxed text-white/70">
              Your appointment remains reserved for 10 minutes
              while payment is pending. Complete payment before
              the reservation expires.
            </p>

            {paymentData?.payment?.expires_at && (
              <p className="mt-3 text-xs text-white/60">
                Reservation expiry:{" "}
                {formatExpiry(paymentData.payment.expires_at)}
                {" "}Kigali time
              </p>
            )}

            <div className="mt-6 rounded-xl border border-gold/30 p-3 text-xs leading-relaxed text-gold">
              Development mode: payment is simulated. No real
              mobile money transaction will occur.
            </div>

          </aside>

        </div>


        {/* SIMULATION ACTIONS */}

        <div className="mt-8 rounded-3xl border border-dashed border-ink/25 p-6">

          <h2 className="font-display text-xl font-bold">
            Payment simulation
          </h2>

          <p className="mt-2 text-sm text-ink/60">
            These controls are for development testing only.
            They simulate the result that a real payment provider
            would send to our backend.
          </p>

          {failed ? (

            <button
              type="button"
              disabled={isProcessing}
              onClick={retryPayment}
              className="mt-5 w-full rounded-full bg-gold px-6 py-3.5 font-medium text-ink transition hover:bg-gold-light disabled:opacity-50 sm:w-auto"
            >
              {submit.status === "retrying"
                ? "Starting new payment..."
                : "Retry payment"}
            </button>

          ) : (

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => simulatePayment("successful")}
                className="rounded-full bg-gold px-6 py-3.5 font-medium text-ink transition hover:bg-gold-light disabled:opacity-50"
              >
                {submit.status === "processing"
                  ? "Processing..."
                  : "Simulate successful payment"}
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => simulatePayment("failed")}
                className="rounded-full border border-ink/20 px-6 py-3.5 font-medium transition hover:bg-smoke disabled:opacity-50"
              >
                Simulate failed payment
              </button>

            </div>

          )}

        </div>

      </div>
    );
  }


  const ready = Boolean(
    service && stylist && date && slot
  );


  return (
    <div className="mx-auto max-w-6xl px-5 py-12 md:py-16">

      <h1 className="font-display text-4xl font-bold md:text-5xl">
        Book an appointment
      </h1>

      <p className="mt-3 max-w-xl text-ink/70">
        Choose your preferred service, stylist, date and available time
        to complete your appointment.
      </p>


      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_22rem]">

        <div className="min-w-0 space-y-12">

          {/* STEP 1: SERVICES */}

          <Step number={1} title="Choose a service">

            {services.status === "loading" && (
              <RowSkeleton />
            )}

            {services.status === "error" && (
              <ErrorBox
                title="We couldn’t load the services."
                message={services.error}
                onRetry={services.reload}
              />
            )}

            {services.status === "ready" &&
              services.data.length === 0 && (
                <EmptyBox
                  title="No services yet"
                  message="Please check back soon."
                />
              )}

            {services.status === "ready" &&
              services.data.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">

                  {services.data.map((s) => {
                    const selected =
                      Number(s.id) === Number(serviceId);

                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => chooseService(s.id)}
                        className={option(selected)}
                      >
                        <span className="flex items-baseline justify-between gap-3">

                          <span className="font-display text-lg font-bold">
                            {s.name}
                          </span>

                          <span
                            className={`text-sm font-medium ${
                              selected ? "text-gold" : "text-ink"
                            }`}
                          >
                            {formatPrice(s.price)}
                          </span>

                        </span>

                        <span
                          className={`mt-1 block text-sm ${
                            selected ? "text-white/70" : "text-ink/60"
                          }`}
                        >
                          {formatDuration(s.duration_min)}
                        </span>
                      </button>
                    );
                  })}

                </div>
              )}

          </Step>


          {/* STEP 2: STYLISTS */}

          <Step number={2} title="Choose a stylist">

            {!serviceId && (
              <p className="rounded-2xl bg-smoke p-5 text-sm text-ink/70">
                Please choose a service first to see the available stylists.
              </p>
            )}

            {serviceId && stylists.status === "loading" && (
              <RowSkeleton count={2} />
            )}

            {serviceId && stylists.status === "error" && (
              <ErrorBox
                title="We couldn’t load the stylists."
                message={stylists.error}
                onRetry={stylists.reload}
              />
            )}

            {serviceId &&
              stylists.status === "ready" &&
              stylists.data.length === 0 && (
                <EmptyBox
                  title="No stylists available for this service"
                  message="Please choose another service or contact the salon."
                />
              )}

            {serviceId &&
              stylists.status === "ready" &&
              stylists.data.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">

                  {stylists.data.map((s) => {
                    const selected =
                      String(s.id) === String(stylistId);

                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => chooseStylist(s.id)}
                        className={`${option(selected)} flex items-center gap-4`}
                      >
                        <Avatar
                          stylist={s}
                          selected={selected}
                        />

                        <span>
                          <span className="block font-display text-lg font-bold">
                            {s.full_name}
                          </span>

                          {s.specialty && (
                            <span
                              className={`block text-sm ${
                                selected ? "text-gold" : "text-ink/60"
                              }`}
                            >
                              {s.specialty}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}

                </div>
              )}

          </Step>


          {/* STEP 3: DATE */}

          <Step number={3} title="Pick a date">

            {days.length === 0 ? (
              <div className="h-24 animate-pulse rounded-2xl bg-smoke" />
            ) : (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">

                {days.map((d) => {
                  const selected = d.value === date;

                  return (
                    <button
                      key={d.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => chooseDate(d.value)}
                      className={`flex flex-col items-center rounded-2xl border px-2 py-3 transition ${
                        selected
                          ? "border-ink bg-ink text-white"
                          : "border-ink/15 bg-white hover:border-ink"
                      }`}
                    >
                      <span className="text-xs opacity-70">
                        {d.weekday}
                      </span>

                      <span className="font-display text-2xl font-bold">
                        {d.day}
                      </span>

                      <span className="text-xs opacity-70">
                        {d.month}
                      </span>
                    </button>
                  );
                })}

              </div>
            )}

          </Step>


          {/* STEP 4: AVAILABLE TIMES */}

          <Step number={4} title="Pick a time">

            {!canLoadSlots && (
              <p className="rounded-2xl bg-smoke p-5 text-sm text-ink/70">
                Choose a service and an eligible stylist to see the free times.
              </p>
            )}

            {canLoadSlots && slots.status === "loading" && (
              <div
                className="grid grid-cols-3 gap-2 sm:grid-cols-4"
                aria-busy="true"
              >
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-12 animate-pulse rounded-xl bg-smoke"
                  />
                ))}
              </div>
            )}

            {canLoadSlots && slots.status === "error" && (
              <ErrorBox
                title="We couldn’t load the free times."
                message={slots.error}
                onRetry={slots.reload}
              />
            )}

            {canLoadSlots &&
              slots.status === "ready" &&
              slots.data.slots.length === 0 && (
                <EmptyBox
                  title="No free times on this day"
                  message="Try another date, or another stylist."
                />
              )}

            {canLoadSlots &&
              slots.status === "ready" &&
              slots.data.slots.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">

                  {slots.data.slots.map((s) => {
                    const selected = slot?.start === s.start;

                    return (
                      <button
                        key={s.start}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setSlot(s);

                          setSubmit({
                            status: "idle",
                            error: "",
                          });
                        }}
                        className={`rounded-xl border py-3 font-medium transition ${
                          selected
                            ? "border-gold bg-gold text-ink"
                            : "border-ink/15 bg-white hover:border-ink"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}

                </div>
              )}

          </Step>

        </div>


        {/* BOOKING SUMMARY */}

        <aside className="dark-surface self-start rounded-3xl bg-ink p-6 text-white lg:sticky lg:top-24">

          <h2 className="font-display text-xl font-bold">
            Your booking
          </h2>

          <dl className="mt-5 space-y-4 text-sm">

            <SummaryRow
              label="Service"
              value={
                service
                  ? `${service.name}, ${formatDuration(
                      service.duration_min
                    )}`
                  : null
              }
            />

            <SummaryRow
              label="Stylist"
              value={stylist?.full_name}
            />

            <SummaryRow
              label="When"
              value={
                date && slot
                  ? `${formatLongDate(date)} at ${slot.label}`
                  : null
              }
            />

          </dl>


          {service && (
            <>
              <div className="mt-6 flex items-baseline justify-between border-t border-white/15 pt-5">
                <span className="text-white/70">
                  Total
                </span>

                <span className="font-display text-2xl font-bold text-gold">
                  {formatPrice(service.price)}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-white/60">
                    30% deposit
                  </span>

                  <strong>
                    {formatPrice(Math.round(service.price * 0.3))}
                  </strong>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-white/60">
                    70% balance
                  </span>

                  <strong>
                    {formatPrice(
                      service.price - Math.round(service.price * 0.3)
                    )}
                  </strong>
                </div>
              </div>
            </>
          )}


          <div className="mt-6 border-t border-white/15 pt-5">

            <label
              htmlFor="booking-payment-method"
              className="block text-sm font-medium"
            >
              Payment method
            </label>

            <select
              id="booking-payment-method"
              value={paymentMethod}
              onChange={(event) =>
                setPaymentMethod(event.target.value)
              }
              className="mt-2 w-full rounded-xl border border-white/20 bg-white px-3 py-3 text-sm text-ink outline-none"
            >
              <option value="mtn_momo">
                MTN Mobile Money
              </option>

              <option value="airtel_money">
                Airtel Money
              </option>
            </select>

            <label
              htmlFor="booking-phone"
              className="mt-4 block text-sm font-medium"
            >
              Mobile money number
            </label>

            <input
              id="booking-phone"
              type="tel"
              value={phoneNumber}
              onChange={(event) =>
                setPhoneNumber(event.target.value)
              }
              placeholder="e.g. 0780000000"
              className="mt-2 w-full rounded-xl border border-white/20 bg-white px-3 py-3 text-sm text-ink outline-none placeholder:text-ink/40"
            />

          </div>


          {submit.status === "error" && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {submit.error}
            </p>
          )}


          <button
            type="button"
            disabled={
              !ready ||
              submit.status === "submitting"
            }
            onClick={confirm}
            className="mt-6 w-full rounded-full bg-gold px-6 py-3.5 font-medium text-ink transition hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submit.status === "submitting"
              ? "Creating booking..."
              : "Continue to payment"}
          </button>

          <p className="mt-3 text-center text-xs text-white/50">
            A 30% advance payment is required to confirm your appointment.
          </p>

        </aside>

      </div>

    </div>
  );
}
