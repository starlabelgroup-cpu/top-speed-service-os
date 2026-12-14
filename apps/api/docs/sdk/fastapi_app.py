# Example: FastAPI client for Top Speed Service OS API
import os, uuid, httpx
from fastapi import FastAPI, Request
BASE = os.environ.get("TOPSPEED_API", "https://top-speed-service-os.vercel.app/api/v1")
H = {"X-API-Version": "v1"}
app = FastAPI()
@app.get("/health")
async def health():
    async with httpx.AsyncClient(timeout=10) as c: return (await c.get(f"{BASE}/health", headers=H)).json()
@app.get("/openapi")
async def openapi():
    async with httpx.AsyncClient(timeout=10) as c: return (await c.get(f"{BASE}/openapi.json", headers=H)).json()
@app.post("/bookings")
async def bookings(req: Request):
    async with httpx.AsyncClient(timeout=15) as c:
        r = await c.post(f"{BASE}/bookings", json=await req.json(),
                         headers={**H, "Idempotency-Key": str(uuid.uuid4())})
    return r.json()
