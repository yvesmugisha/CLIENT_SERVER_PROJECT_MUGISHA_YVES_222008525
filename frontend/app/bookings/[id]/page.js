import { Suspense } from "react";
import BookingDetail from "@/components/BookingDetail";

export const metadata = { title: "Booking details" };

export default function BookingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-5 py-16" aria-busy="true">
          <div className="aspect-[16/9] animate-pulse rounded-3xl bg-smoke" />
        </div>
      }
    >
      <BookingDetail />
    </Suspense>
  );
}
