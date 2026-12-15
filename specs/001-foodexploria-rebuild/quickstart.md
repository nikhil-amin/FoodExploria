# Quickstart

```bash
docker compose up --build
# open http://localhost:8081
```

Demo accounts (made up, password `demo1234`): customers `riya.customer`, `arjun.customer`;
managers `meera.manager`, `kabir.manager`, `tara.manager`.

Development without Docker for the apps:

```bash
docker compose up -d db
cd backend && ./gradlew bootRun          # http://localhost:8080, API docs /api/docs
cd frontend && npm install && npm run dev  # http://localhost:5173 (proxies /api and /images)
```

Tests: `cd backend && ./gradlew test` (needs Docker for Testcontainers), `cd frontend && npm test`,
end-to-end: `docker compose up -d --build && cd frontend && npm run e2e:docker`.
