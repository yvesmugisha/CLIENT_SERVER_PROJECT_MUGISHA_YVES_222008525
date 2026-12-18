
from django.urls import path
from . import views

urlpatterns = [
    path("me/", views.Me.as_view()),

    # Services and stylists
    path("services/", views.ServiceList.as_view()),
    path("services/<int:pk>/", views.ServiceDetail.as_view()),
    path("stylists/", views.StylistList.as_view()),

    # Bookings
    path("bookings/", views.BookingList.as_view()),
    path("bookings/<int:pk>/", views.BookingDetail.as_view()),

    # Payments
    path(
        "bookings/<int:booking_id>/payments/",
        views.PaymentRetryCreate.as_view(),
    ),
    path(
        "payments/<int:payment_id>/",
        views.PaymentStatusView.as_view(),
    ),
    path(
        "payments/<int:payment_id>/simulate/",
        views.PaymentSimulation.as_view(),
    ),

    # Slots and analytics
    path("slots/", views.FreeSlots.as_view()),
    path("analytics/busiest-hours/", views.BusiestHours.as_view()),
]
