
import { Suspense } from "react";
import BookingFlow from "@/components/BookingFlow";
import RequireLogin from "@/components/RequireLogin";

export default function BookPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-5 py-16">
          <div className="h-9 w-56 animate-pulse rounded bg-smoke" />
          <div className="mt-6 h-24 animate-pulse rounded-2xl bg-smoke" />
        </div>
      }
    >
      <RequireLogin>
        <BookingFlow />
      </RequireLogin>
    </Suspense>
  );
}
