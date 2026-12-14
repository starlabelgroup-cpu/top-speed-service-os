# Example: Django views calling Top Speed Service OS API
import os, uuid, requests
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
import json
BASE = os.environ.get("TOPSPEED_API", "https://top-speed-service-os.vercel.app/api/v1")
H = {"X-API-Version": "v1"}
@require_GET
def health(request): return JsonResponse(requests.get(f"{BASE}/health", headers=H, timeout=10).json())
@require_GET
def openapi(request): return JsonResponse(requests.get(f"{BASE}/openapi.json", headers=H, timeout=10).json())
@require_POST
def bookings(request):
    r = requests.post(f"{BASE}/bookings", json=json.loads(request.body or b"{}"),
                      headers={**H, "Idempotency-Key": str(uuid.uuid4())}, timeout=15)
    return JsonResponse(r.json(), status=r.status_code)
