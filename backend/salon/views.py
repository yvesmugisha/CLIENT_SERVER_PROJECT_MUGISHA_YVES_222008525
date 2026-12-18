from django.db.models import Q
from collections import Counter
from datetime import datetime, time, timedelta, timezone as dt_timezone
from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Booking,
    Payment,
    Profile,
    Service,
    StylistService,
)

from .serializers import (
    BookingSerializer,
    PaymentRetrySerializer,
    PaymentSerializer,
    ServiceSerializer,
    StylistSerializer,
)


# ==================================================
# SALON SETTINGS
# ==================================================

KIGALI = dt_timezone(timedelta(hours=2))

OPEN_TIME = time(8, 0)
CLOSE_TIME = time(18, 0)

SLOT_STEP_MINUTES = 30
PAYMENT_WINDOW_MINUTES = 10
DEPOSIT_RATE = Decimal("0.30")


# ==================================================
# PERMISSIONS
# ==================================================

class IsCustomer(IsAuthenticated):
    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and getattr(request.user, "role", None) == "customer"
        )


class IsStylist(IsAuthenticated):
    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and getattr(request.user, "role", None) == "stylist"
        )


# ==================================================
# GENERAL HELPERS
# ==================================================

def calculate_deposit(total_amount):
    """Calculate a 30% deposit, rounded to a whole RWF."""
    amount = (
        Decimal(total_amount) * DEPOSIT_RATE
    ).quantize(
        Decimal("1"),
        rounding=ROUND_HALF_UP,
    )

    return max(1, int(amount))


def stylist_has_assignments(stylist):
    return StylistService.objects.filter(
        stylist_id=stylist.id
    ).exists()


def stylist_offers_service(stylist, service):
    """
    Enforce configured stylist-service assignments.
    Keep legacy behaviour for stylists without assignments.
    """
    if not stylist_has_assignments(stylist):
        return True

    return StylistService.objects.filter(
        stylist_id=stylist.id,
        service_id=service.id,
    ).exists()



def bookings_for(user):
    """
    Retrieve bookings using the authenticated user's Profile ID.
    Customers see their own bookings.
    Stylists see appointments assigned to them.
    """
    queryset = Booking.objects.select_related(
        "customer",
        "stylist",
        "service",
    ).order_by("start_time")

    profile = user.profile

    if profile.role == "stylist":
        return queryset.filter(stylist_id=request.user.profile.id,)

    if profile.role == "customer":
        return queryset.filter(customer_id=profile.id)

    return queryset.none()


def expire_pending_bookings():
    """
    Expire unpaid payment attempts and release booking holds
    once their original payment window has ended.
    """
    now = timezone.now()

    with transaction.atomic():
        expired_bookings = Booking.objects.filter(
            status="pending_payment",
            payment_attempts__expires_at__lte=now,
        ).distinct()

        booking_ids = list(
            expired_bookings.values_list("id", flat=True)
        )

        if not booking_ids:
            return

        Payment.objects.filter(
            booking_id__in=booking_ids,
            status="pending",
            expires_at__lte=now,
        ).update(status="expired")

        for booking in Booking.objects.filter(
            id__in=booking_ids,
            status="pending_payment",
        ):
            has_active_attempt = Payment.objects.filter(
                booking=booking,
                status="pending",
                expires_at__gt=now,
            ).exists()

            if not has_active_attempt:
                booking.status = "expired"
                booking.save(update_fields=["status"])


def create_payment_attempt(
    booking,
    payment_method,
    phone_number,
    expires_at,
):
    """Create a development-only payment attempt."""
    total = booking.service.price
    deposit = calculate_deposit(total)

    return Payment.objects.create(
        booking=booking,
        provider="simulation",
        payment_method=payment_method,
        amount=deposit,
        total_amount=total,
        balance_amount=total - deposit,
        currency="RWF",
        status="pending",
        phone_number=phone_number or None,
        is_test=True,
        expires_at=expires_at,
    )


def payment_response(booking, payment):
    return {
        "booking": BookingSerializer(booking).data,
        "payment": PaymentSerializer(payment).data,
        "payment_summary": {
            "total_amount": payment.total_amount,
            "deposit_amount": payment.amount,
            "balance_amount": payment.balance_amount,
            "currency": payment.currency,
            "deposit_percentage": 30,
            "payment_window_minutes": PAYMENT_WINDOW_MINUTES,
        },
    }


# ==================================================
# CURRENT USER
# ==================================================

class Me(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = request.user.profile

        return Response({
            "id": str(profile.id),
            "full_name": profile.full_name,
            "role": profile.role,
            "photo_url": profile.photo_url,
            "bio": profile.bio,
            "specialty": profile.specialty,
        })


# ==================================================
# SERVICES
# ==================================================

class ServiceList(generics.ListAPIView):
    queryset = Service.objects.all()
    serializer_class = ServiceSerializer
    permission_classes = [AllowAny]


class ServiceDetail(generics.RetrieveAPIView):
    queryset = Service.objects.all()
    serializer_class = ServiceSerializer
    permission_classes = [AllowAny]


# ==================================================
# STYLISTS
# ==================================================

class StylistList(generics.ListAPIView):
    serializer_class = StylistSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Profile.objects.filter(
            role="stylist"
        ).order_by("full_name")

        service_id = self.request.query_params.get("service")

        if not service_id:
            return queryset

        if not Service.objects.filter(pk=service_id).exists():
            return queryset.none()

        configured_stylists = StylistService.objects.values_list(
            "stylist_id",
            flat=True,
        ).distinct()

        matching_stylists = StylistService.objects.filter(
            service_id=service_id
        ).values_list(
            "stylist_id",
            flat=True,
        )

        return queryset.filter(
            Q(id__in=matching_stylists)
            | ~Q(id__in=configured_stylists)
        )


# ==================================================
# BOOKINGS: LIST AND CREATE
# ==================================================

class BookingList(generics.ListCreateAPIView):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = bookings_for(self.request.user)

        if self.request.query_params.get("upcoming") == "1":
            queryset = queryset.filter(
                status="confirmed",
                end_time__gt=timezone.now(),
            )

        return queryset

    def create(self, request, *args, **kwargs):
        if request.user.role != "customer":
            return Response(
                {"detail": "Only customers can create bookings."},
                status=status.HTTP_403_FORBIDDEN,
            )

        expire_pending_bookings()

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        stylist = data["stylist"]
        service = data["service"]
        start_time = data["start_time"]
        payment_method = data["payment_method"]
        phone_number = data.get("phone_number", "")

        if not stylist_offers_service(stylist, service):
            return Response(
                {
                    "detail": (
                        f"{stylist.full_name} does not offer "
                        f"{service.name}."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        local_start = timezone.localtime(start_time, KIGALI)

        duration = timedelta(minutes=service.duration_min)
        end_time = start_time + duration

        local_end = timezone.localtime(end_time, KIGALI)

        if (
            local_start.date() != local_end.date()
            or local_start.time().replace(tzinfo=None) < OPEN_TIME
            or local_end.time().replace(tzinfo=None) > CLOSE_TIME
        ):
            return Response(
                {
                    "detail": (
                        "Bookings must be within salon opening "
                        "hours (08:00–18:00)."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()
        expires_at = now + timedelta(
            minutes=PAYMENT_WINDOW_MINUTES
        )

        try:
            with transaction.atomic():
                conflicts = Booking.objects.filter(
                    stylist=stylist,
                    status__in=["confirmed", "pending_payment"],
                    start_time__lt=end_time,
                    end_time__gt=start_time,
                )

                if conflicts.exists():
                    return Response(
                        {
                            "detail": (
                                "This time slot is no longer available."
                            )
                        },
                        status=status.HTTP_409_CONFLICT,
                    )

                booking = Booking.objects.create(
                    customer=request.user.profile,
                    stylist=stylist,
                    service=service,
                    start_time=start_time,
                    end_time=end_time,
                    status="pending_payment",
                )

                payment = create_payment_attempt(
                    booking=booking,
                    payment_method=payment_method,
                    phone_number=phone_number,
                    expires_at=expires_at,
                )

        except IntegrityError:
            return Response(
                {
                    "detail": (
                        "This time slot has just been booked. "
                        "Please choose another available time."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )

        return Response(
            payment_response(booking, payment),
            status=status.HTTP_201_CREATED,
        )


# ==================================================
# PAYMENT RETRIES
# ==================================================

class PaymentRetryCreate(APIView):
    permission_classes = [IsCustomer]

    def post(self, request, booking_id):
        expire_pending_bookings()

        serializer = PaymentRetrySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                booking = Booking.objects.select_for_update().get(
                    pk=booking_id,
                    customer_id=request.user.id,
                )

                if booking.status != "pending_payment":
                    return Response(
                        {
                            "detail": (
                                "This booking is no longer awaiting payment."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                first_attempt = booking.payment_attempts.order_by(
                    "created_at"
                ).first()

                if not first_attempt:
                    return Response(
                        {"detail": "No payment attempt was found."},
                        status=status.HTTP_404_NOT_FOUND,
                    )

                expires_at = first_attempt.expires_at

                if timezone.now() >= expires_at:
                    booking.status = "expired"
                    booking.save(update_fields=["status"])

                    Payment.objects.filter(
                        booking=booking,
                        status="pending",
                    ).update(status="expired")

                    return Response(
                        {
                            "detail": (
                                "The payment window has expired. "
                                "Please make a new booking."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                active_attempt = Payment.objects.filter(
                    booking=booking,
                    status="pending",
                    expires_at__gt=timezone.now(),
                ).exists()

                if active_attempt:
                    return Response(
                        {
                            "detail": (
                                "There is already a pending payment "
                                "attempt for this booking."
                            )
                        },
                        status=status.HTTP_409_CONFLICT,
                    )

                payment = create_payment_attempt(
                    booking=booking,
                    payment_method=serializer.validated_data[
                        "payment_method"
                    ],
                    phone_number=serializer.validated_data.get(
                        "phone_number", ""
                    ),
                    expires_at=expires_at,
                )

        except Booking.DoesNotExist:
            return Response(
                {"detail": "Booking not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            payment_response(booking, payment),
            status=status.HTTP_201_CREATED,
        )


# ==================================================
# PAYMENT SIMULATION
# ==================================================

class PaymentSimulation(APIView):
    """
    Development-only endpoint.
    Never use this endpoint to process real payments.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request, payment_id):
        if not settings.DEBUG:
            return Response(
                {"detail": "Not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if request.user.role != "customer":
            return Response(
                {"detail": "Only customers can use this endpoint."},
                status=status.HTTP_403_FORBIDDEN,
            )

        outcome = request.data.get("outcome")

        if outcome not in ["successful", "failed"]:
            return Response(
                {
                    "detail": (
                        "Outcome must be 'successful' or 'failed'."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        expire_pending_bookings()

        try:
            with transaction.atomic():
                payment = Payment.objects.select_for_update().select_related(
                    "booking",
                    "booking__service",
                ).get(
                    pk=payment_id,
                    booking__customer_id=request.user.id,
                )

                booking = Booking.objects.select_for_update().get(
                    pk=payment.booking_id
                )

                if payment.status != "pending":
                    return Response(
                        {
                            "detail": (
                                f"This payment is already {payment.status}."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if booking.status != "pending_payment":
                    return Response(
                        {
                            "detail": (
                                "This booking is no longer awaiting payment."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if timezone.now() >= payment.expires_at:
                    payment.status = "expired"
                    payment.save(update_fields=["status"])

                    booking.status = "expired"
                    booking.save(update_fields=["status"])

                    return Response(
                        {
                            "detail": (
                                "The payment window has expired."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                payment.provider_response = {
                    "simulation": True,
                    "outcome": outcome,
                    "message": "Development payment simulation.",
                }

                if outcome == "successful":
                    payment.status = "successful"
                    payment.verified_at = timezone.now()

                    Payment.objects.filter(
                        booking=booking,
                        status="pending",
                    ).exclude(
                        pk=payment.pk
                    ).update(status="expired")

                    booking.status = "confirmed"
                    booking.save(update_fields=["status"])

                else:
                    payment.status = "failed"

                payment.save()

        except Payment.DoesNotExist:
            return Response(
                {"detail": "Payment not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {
                "detail": (
                    "Payment successful. Your booking is confirmed."
                    if outcome == "successful"
                    else (
                        "Payment failed. You can retry using "
                        "another payment method before the "
                        "payment window expires."
                    )
                ),
                "payment": PaymentSerializer(payment).data,
                "booking": BookingSerializer(booking).data,
            },
            status=status.HTTP_200_OK,
        )


# ==================================================
# PAYMENT STATUS
# ==================================================

class PaymentStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, payment_id):
        expire_pending_bookings()

        payment = Payment.objects.filter(
            pk=payment_id,
            booking__customer_id=request.user.id,
        ).select_related("booking").first()

        if not payment:
            return Response(
                {"detail": "Payment not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({
            "payment": PaymentSerializer(payment).data,
            "booking_status": payment.booking.status,
        })


# ==================================================
# BOOKING DETAILS, CANCELLATION AND COMPLETION
# ==================================================

class BookingDetail(generics.RetrieveAPIView):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return bookings_for(self.request.user)

    def delete(self, request, *args, **kwargs):
        booking = self.get_object()

        if request.user.role != "customer":
            return Response(
                {"detail": "Only customers can cancel bookings."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if booking.status == "pending_payment":
            with transaction.atomic():
                booking.status = "cancelled"
                booking.save(update_fields=["status"])

                Payment.objects.filter(
                    booking=booking,
                    status="pending",
                ).update(status="expired")

            return Response(status=status.HTTP_204_NO_CONTENT)

        if booking.status != "confirmed":
            return Response(
                {
                    "detail": (
                        "Only pending or confirmed bookings "
                        "can be cancelled."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        time_remaining = booking.start_time - timezone.now()

        if time_remaining < timedelta(hours=12):
            return Response(
                {
                    "detail": (
                        "Bookings can only be cancelled at least "
                        "12 hours before the scheduled start time. "
                        "Please contact the salon for assistance."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = "cancelled"
        booking.save(update_fields=["status"])

        return Response(status=status.HTTP_204_NO_CONTENT)

    def patch(self, request, *args, **kwargs):
        booking = self.get_object()

        if request.user.role != "stylist":
            return Response(
                {"detail": "Only stylists can complete bookings."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if booking.status != "confirmed":
            return Response(
                {"detail": "Only confirmed bookings can be completed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if booking.end_time > timezone.now():
            return Response(
                {
                    "detail": (
                        "This appointment cannot be marked as "
                        "completed before its scheduled end time."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = "completed"
        booking.save(update_fields=["status"])

        return Response(
            self.get_serializer(booking).data,
            status=status.HTTP_200_OK,
        )


# ==================================================
# AVAILABLE APPOINTMENT SLOTS
# ==================================================

class FreeSlots(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        expire_pending_bookings()

        stylist_id = request.query_params.get("stylist")
        service_id = request.query_params.get("service")
        date_value = request.query_params.get("date")

        if not stylist_id or not service_id or not date_value:
            return Response(
                {
                    "detail": (
                        "Stylist, service and date are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            selected_date = datetime.strptime(
                date_value,
                "%Y-%m-%d",
            ).date()

            stylist = Profile.objects.get(
                pk=stylist_id,
                role="stylist",
            )

            service = Service.objects.get(pk=service_id)

        except ValueError:
            return Response(
                {"detail": "Invalid date, stylist or service."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except (Profile.DoesNotExist, Service.DoesNotExist):
            return Response(
                {
                    "detail": (
                        "The selected stylist or service was not found."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not stylist_offers_service(stylist, service):
            return Response(
                {
                    "detail": (
                        f"{stylist.full_name} does not offer "
                        f"{service.name}."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        duration = timedelta(minutes=service.duration_min)

        opening = datetime.combine(selected_date, OPEN_TIME)
        closing = datetime.combine(selected_date, CLOSE_TIME)

        opening = timezone.make_aware(opening, KIGALI)
        closing = timezone.make_aware(closing, KIGALI)

        now = timezone.now()

        existing_bookings = Booking.objects.filter(
            stylist=stylist,
            status__in=["confirmed", "pending_payment"],
            start_time__lt=closing,
            end_time__gt=opening,
        )

        slots = []
        current = opening

        while current + duration <= closing:
            slot_end = current + duration

            if current > now:
                conflict = existing_bookings.filter(
                    start_time__lt=slot_end,
                    end_time__gt=current,
                ).exists()

                if not conflict:
                    slots.append({
                        "start": current.isoformat(),
                        "label": current.strftime("%I:%M %p"),
                    })

            current += timedelta(
                minutes=SLOT_STEP_MINUTES
            )

        return Response({
            "date": selected_date.isoformat(),
            "slots": slots,
        })


# ==================================================
# STYLIST BUSIEST HOURS ANALYTICS
# ==================================================

class BusiestHours(APIView):
    permission_classes = [IsStylist]

    def get(self, request):
        bookings = Booking.objects.filter(
            stylist_id=request.user.id,
            status__in=["confirmed", "completed"],
        )

        hours = Counter()

        for booking in bookings:
            local_start = timezone.localtime(
                booking.start_time,
                KIGALI,
            )
            hours[local_start.hour] += 1

        results = [
            {
                "hour": f"{hour:02d}:00",
                "bookings": count,
            }
            for hour, count in sorted(hours.items())
        ]

        return Response({"hours": results})
