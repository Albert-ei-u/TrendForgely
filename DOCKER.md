# Docker development and deployment

## Requirements

- Docker Desktop with Compose
- A local `.env.local` file based on `.env.example`

## Build and run

```bash
docker compose up --build
```

Open <http://localhost:3000>.

Stop the container with:

```bash
docker compose down
```

The image uses a multi-stage build. Dependencies and build tools stay in the
builder stages; the final image contains only the Next.js standalone server
and production assets. Secrets are supplied at runtime through `.env.local`
and are not copied into the image.

## Production notes

- Set production environment variables in the hosting platform or secret manager.
- Do not commit `.env.local` or bake secrets into the Dockerfile.
- The current in-memory caches remain per container. Use shared Redis/Upstash
  caching when running multiple containers.
