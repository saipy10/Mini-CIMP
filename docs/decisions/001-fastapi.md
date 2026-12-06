# ADR 001: FastAPI over Django

## Decision
Use **FastAPI** as the web framework for Mini CIMP.

## Rationale
- Native async/await support and high performance for I/O-bound control-plane APIs.
- Built-in Pydantic v2 validation and automatic OpenAPI/Swagger generation.
- Lightweight and unopinionated, making it easy to enforce clean separation between API, service, repository, and worker layers without Django's tightly coupled ORM/admin conventions.
