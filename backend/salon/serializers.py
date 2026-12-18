
from rest_framework import serializers
from django.utils import timezone

from .models import (
    Booking,
    Payment,
    Profile,
    Service,
    StylistService,
)


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = [
            "id",
            "name",
            "duration_min",
            "price",
            "description",
            "image_url",
        ]


class StylistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = [
            "id",
            "full_name",
            "photo_url",
            "bio",
            "specialty",
        ]


class BookingSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(
        source="customer.full_name",
        read_only=True,
    )

    payment_method = serializers.ChoiceField(
        choices=[
            ("mtn_momo", "MTN Mobile Money"),
            ("airtel_money", "Airtel Money"),
        ],
        write_only=True,
        required=True,
    )

    phone_number = serializers.CharField(
        max_length=20,
        required=False,
        allow_blank=True,
        write_only=True,
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "customer",
            "customer_name",
            "stylist",
            "service",
            "start_time",
            "end_time",
            "status",
            "payment_method",
            "phone_number",
        ]

        read_only_fields = [
            "id",
            "customer",
            "customer_name",
            "end_time",
            "status",
        ]

    def validate_start_time(self, value):
        if value <= timezone.now():
            raise serializers.ValidationError(
                "Start time must be in the future."
            )
        return value

    def validate_stylist(self, value):
        if value.role != "stylist":
            raise serializers.ValidationError(
                "This user is not a stylist."
            )
        return value

    def validate(self, attrs):
        stylist = attrs.get("stylist")
        service = attrs.get("service")

        if stylist and service:
            has_assignments = StylistService.objects.filter(
                stylist=stylist
            ).exists()

            if has_assignments:
                is_assigned = StylistService.objects.filter(
                    stylist=stylist,
                    service=service,
                ).exists()

                if not is_assigned:
                    raise serializers.ValidationError({
                        "service": (
                            f"{stylist.full_name} does not offer "
                            f"{service.name}."
                        )
                    })

        return attrs


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            "id",
            "booking",
            "provider",
            "payment_method",
            "amount",
            "total_amount",
            "balance_amount",
            "currency",
            "status",
            "reference",
            "expires_at",
            "is_test",
            "created_at",
        ]

        read_only_fields = fields


class PaymentRetrySerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(
        choices=[
            ("mtn_momo", "MTN Mobile Money"),
            ("airtel_money", "Airtel Money"),
        ]
    )

    phone_number = serializers.CharField(
        max_length=20,
        required=False,
        allow_blank=True,
    )
