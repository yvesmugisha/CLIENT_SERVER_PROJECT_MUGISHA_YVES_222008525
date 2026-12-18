
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(request):
    return JsonResponse({
        "status": "healthy",
        "service": "Ella Beauty API",
    })


urlpatterns = [
    path("health/", health_check),
    path("admin/", admin.site.urls),
    path("api/", include("salon.urls")),
]
