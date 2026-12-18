"""Small failure counter on top of Django's cache.

The default cache lives inside one server process. With several gunicorn
workers each worker counts separately, so the real limit can be a few times
higher. Switch CACHES to a shared cache (for example Redis) when traffic grows.
"""

import hashlib

from django.core.cache import cache


def _key(scope, identifier):
    digest = hashlib.sha256(identifier.encode("utf-8")).hexdigest()
    return f"ratelimit:{scope}:{digest}"


def failure_count(scope, identifier):
    return cache.get(_key(scope, identifier), 0)


def record_failure(scope, identifier, window_seconds):
    key = _key(scope, identifier)
    if cache.add(key, 1, window_seconds):
        return 1
    try:
        return cache.incr(key)
    except ValueError:  # the key expired between add() and incr()
        cache.set(key, 1, window_seconds)
        return 1


def clear(scope, identifier):
    cache.delete(_key(scope, identifier))


def client_ip(request):
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "unknown")
