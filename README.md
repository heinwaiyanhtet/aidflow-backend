# dsiasia-impact-tracker-dashboard

This is the backend service for the **DSI Asia Impact Tracker Dashboard**, built with **Fastify**, **Prisma**,  **TypeScript** , **Coolify Deployment** and **PostgresSQL**.

See [TESTING.md](TESTING.md) for isolated Playwright API tests and the frontend test-server launcher.

---

## 📚 API Documentation

For detailed API specifications, see the [API Documentation](_api_documentation/).


---

##   Development Guide


```bash

cd dsiasia-impact-tracker-dashboard

npm install

npm run dev


```

## 🌐 Network Resilience

- ✅ **Pagination** for lightweight responses on slow networks (`/api/distributions`).
- 🔍 **Search & filtering** to reduce unnecessary data transfer.
- 📦 **Batch import** endpoint minimizes repeated requests.
- ⚠️ **Graceful error handling** ensures stability under unstable connections.
- 🚀 Deployed via **Coolify** for optimized delivery and scalability.
