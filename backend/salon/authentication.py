import hashlib
import logging
import time

import requests
from django.conf import settings
from django.core.cache import cache
from rest_framework import authentication, exceptions

from .models import Profile

logger = logging.getLogger(__name__)

ATTEMPTS = 3          # how many times to try reaching Supabase
TIMEOUT = 10          # seconds to wait for each try
CACHE_SECONDS = 120   # remember a checked token for 2 minutes


class SupabaseUser:
    is_authenticated = True

    def __init__(self, profile):
        self.profile = profile
        self.id = profile.id
        self.role = profile.role
        self.full_name = profile.full_name


def lookup_user_id(token):
    """Ask Supabase who owns this token. Returns the user id."""
    cache_key = "sb-token-" + hashlib.sha256(token.encode()).hexdigest()
    user_id = cache.get(cache_key)
    if user_id:
        return user_id

    for attempt in range(1, ATTEMPTS + 1):
        try:
            response = requests.get(
                f"{settings.SUPABASE_URL}/auth/v1/user",
                headers={
                    "apikey": settings.SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": f"Bearer {token}",
                },
                timeout=TIMEOUT,
            )
        except requests.RequestException as error:
            logger.warning(
                "Supabase login check failed (try %s of %s): %s",
                attempt, ATTEMPTS, error,
            )
            time.sleep(0.5)
            continue

        if response.status_code != 200:
            raise exceptions.AuthenticationFailed("Invalid or expired token.")

        user_id = response.json()["id"]
        cache.set(cache_key, user_id, CACHE_SECONDS)
        return user_id

    raise exceptions.AuthenticationFailed(
        "Could not reach the login service. Please try again."
    )


class SupabaseAuthentication(authentication.BaseAuthentication):
    def authenticate(self, request):
        header = request.headers.get("Authorization", "")
        if not header:
            return None

        parts = header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise exceptions.AuthenticationFailed(
                "Use the header: Authorization: Bearer <token>")

        user_id = lookup_user_id(parts[1])

        try:
            profile = Profile.objects.get(pk=user_id)
        except Profile.DoesNotExist:
            raise exceptions.AuthenticationFailed("No profile found for this account.")

        return (SupabaseUser(profile), parts[1])

    def authenticate_header(self, request):
        return "Bearer"
