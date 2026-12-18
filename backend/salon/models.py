
import uuid

from django.db import models


class Service(models.Model):
    id = models.BigAutoField(primary_key=True)
    name = models.TextField()
    duration_min = models.IntegerField()
    price = models.IntegerField()
    description = models.TextField(null=True, blank=True)
    image_url = models.TextField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "services"

    def __str__(self):
        return self.name


class Profile(models.Model):
    id = models.UUIDField(primary_key=True)
    full_name = models.TextField()
    role = models.TextField()
    photo_url = models.TextField(null=True, blank=True)
    bio = models.TextField(null=True, blank=True)
    specialty = models.TextField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "profiles"

    def __str__(self):
        return self.full_name


class StylistService(models.Model):
    id = models.BigAutoField(primary_key=True)

    stylist = models.ForeignKey(
        Profile,
        on_delete=models.DO_NOTHING,
        db_column="stylist_id",
        related_name="service_assignments",
    )

    service = models.ForeignKey(
        Service,
        on_delete=models.DO_NOTHING,
        db_column="service_id",
        related_name="stylist_assignments",
    )

    created_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = "stylist_services"


class Booking(models.Model):
    id = models.BigAutoField(primary_key=True)

    customer = models.ForeignKey(
        Profile,
        on_delete=models.DO_NOTHING,
        db_column="customer_id",
        related_name="customer_bookings",
    )

    stylist = models.ForeignKey(
        Profile,
        on_delete=models.DO_NOTHING,
        db_column="stylist_id",
        related_name="stylist_bookings",
    )

    service = models.ForeignKey(
        Service,
        on_delete=models.DO_NOTHING,
        db_column="service_id",
    )

    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    status = models.TextField(default="confirmed")

    class Meta:
        managed = False
        db_table = "bookings"

    def __str__(self):
        return f"Booking {self.id} - {self.status}"


class Payment(models.Model):
    id = models.BigAutoField(primary_key=True)

    booking = models.ForeignKey(
        Booking,
        on_delete=models.DO_NOTHING,
        db_column="booking_id",
        related_name="payment_attempts",
    )

    provider = models.TextField(default="simulation")
    payment_method = models.TextField()

    amount = models.IntegerField()
    total_amount = models.IntegerField()
    balance_amount = models.IntegerField()

    currency = models.TextField(default="RWF")
    status = models.TextField(default="pending")

    phone_number = models.TextField(null=True, blank=True)

    reference = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
    )

    provider_transaction_id = models.TextField(
        null=True,
        blank=True,
    )

    is_test = models.BooleanField(default=True)

    provider_response = models.JSONField(
        null=True,
        blank=True,
    )

    expires_at = models.DateTimeField()
    verified_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        managed = False
        db_table = "payments"

    def __str__(self):
        return f"Payment {self.reference} - {self.status}"
