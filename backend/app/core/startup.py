import logging
import os
import time
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings
from app.core.logging import configure_logging

logger = logging.getLogger(__name__)


def run_startup_migrations(max_attempts: int = 5, retry_delay_seconds: float = 2.0) -> bool:
    """Run Alembic migrations with retries for transient database startup delays."""
    configure_logging()
    settings = get_settings()
    safe_url = make_url(settings.DATABASE_URL).render_as_string(hide_password=True)
    alembic_ini = Path(__file__).resolve().parents[2] / "alembic.ini"
    alembic_cfg = Config(str(alembic_ini))

    for attempt in range(1, max_attempts + 1):
        try:
            logger.info(
                "Running database migrations (attempt %s/%s) against %s",
                attempt,
                max_attempts,
                safe_url,
            )
            command.upgrade(alembic_cfg, "head")
            logger.info("Database migrations completed successfully")
            return True
        except (SQLAlchemyError, OSError) as exc:
            logger.warning(
                "Database migration attempt %s/%s failed for %s: %s",
                attempt,
                max_attempts,
                safe_url,
                exc,
            )
            if attempt < max_attempts:
                time.sleep(retry_delay_seconds)

    logger.error(
        "Database unreachable after %s attempts (%s). "
        "Verify DATABASE_URL is configured and PostgreSQL is accepting connections.",
        max_attempts,
        safe_url,
    )
    return False


if __name__ == "__main__":
    ok = run_startup_migrations()
    if not ok and os.getenv("MIGRATIONS_STRICT", "false").lower() == "true":
        raise SystemExit(1)
