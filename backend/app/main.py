from fastapi import FastAPI

from app.routers import admin, auth, branches, copilot, customers, leads, rates, territory, appointments

app = FastAPI(title="Meridian API", version="0.1.0")
for r in (auth, leads, copilot, customers, branches, territory, rates, admin, appointments):
    app.include_router(r.router)

@app.get("/health")
def health():
    return {"status": "ok"}
