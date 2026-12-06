import redis
from fastapi import Depends, HTTPException, status

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.models.user import User


def get_redis_client() -> redis.Redis:
    settings = get_settings()
    return redis.Redis.from_url(
        settings.REDIS_URL,
        decode_responses=True,
        socket_connect_timeout=1,
        socket_timeout=1,
    )


def check_rate_limit(
    current_user: User = Depends(get_current_user),
) -> None:
    """Enforce per-user sliding/fixed-window rate limit using Redis."""
    settings = get_settings()
    try:
        client = get_redis_client()
        key = f"ratelimit:{current_user.id}"
        count = client.incr(key)
        if count == 1:
            client.expire(key, settings.RATE_LIMIT_WINDOW_SECONDS)
        if count > settings.RATE_LIMIT_REQUESTS:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded",
            )
    except redis.RedisError:
        # Fail open if Redis is unavailable so core control plane remains accessible
        return
