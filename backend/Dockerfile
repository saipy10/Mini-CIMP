# Stage 1: Build dependencies
FROM python:3.12-slim AS builder

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip wheel --no-cache-dir --wheel-dir /app/wheels -r requirements.txt

# Stage 2: Runtime image
FROM python:3.12-slim AS runtime

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN addgroup --system minicimp && adduser --system --ingroup minicimp minicimp

COPY --from=builder /app/wheels /wheels
RUN pip install --no-cache-dir /wheels/* && rm -rf /wheels

COPY . .
RUN chown -R minicimp:minicimp /app
USER minicimp

EXPOSE 8000

CMD ["sh", "-c", "python -m app.core.startup && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
