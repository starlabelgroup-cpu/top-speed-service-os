# Gateway Connectors — all GATED / not_connected (no fake connections)
Ramone approval + real accounts/keys required before any of these front the API.

## AWS API Gateway — not_connected
Needs env: AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_API_GATEWAY_ID.
Template: HTTP API with integration URI https://top-speed-service-os.vercel.app/api/v1/{proxy}, route ANY /api/v1/{proxy+}.

## Kong — not_connected
Needs env: KONG_ADMIN_URL, KONG_ADMIN_KEY.
Template (decK): service topspeed -> https://top-speed-service-os.vercel.app, route paths [/api/v1], plugins: rate-limiting, key-auth (partner tier only).

## Azure API Management — not_connected
Needs env: AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP, AZURE_APIM_SERVICE_NAME, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_TENANT_ID.
Template: import /api/v1/openapi.json as API definition; backend = Vercel API URL.

## Apigee — not_connected
Needs env: APIGEE_ORG, APIGEE_ENV, GOOGLE_APPLICATION_CREDENTIALS.
Template: API proxy with target endpoint https://top-speed-service-os.vercel.app/api/v1, SpikeArrest + VerifyAPIKey policies (partner tier).

## Nginx — not_connected (config export only)
Needs: NGINX_GATEWAY_HOST (a host Ramone controls). No Nginx fronts this API today.
```nginx
location /api/v1/ {
  limit_req zone=api burst=20 nodelay;
  proxy_set_header X-API-Version v1;
  proxy_set_header X-Request-Id $request_id;
  proxy_pass https://top-speed-service-os.vercel.app;
}
```
