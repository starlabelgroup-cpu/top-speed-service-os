# Example: Flask client/proxy for Top Speed Service OS API
import os, uuid, requests
from flask import Flask, jsonify, request
BASE = os.environ.get("TOPSPEED_API", "https://top-speed-service-os.vercel.app/api/v1")
H = {"X-API-Version": "v1"}
app = Flask(__name__)
@app.get("/health")
def health(): return jsonify(requests.get(f"{BASE}/health", headers=H, timeout=10).json())
@app.get("/openapi")
def openapi(): return jsonify(requests.get(f"{BASE}/openapi.json", headers=H, timeout=10).json())
@app.post("/bookings")
def bookings():
    r = requests.post(f"{BASE}/bookings", json=request.get_json(),
                      headers={**H, "Idempotency-Key": str(uuid.uuid4())}, timeout=15)
    return jsonify(r.json()), r.status_code
