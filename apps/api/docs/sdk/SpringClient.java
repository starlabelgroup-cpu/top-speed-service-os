// Example: Spring (Java 17+) client for Top Speed Service OS API
import java.net.URI; import java.net.http.*; import java.util.UUID;
public class SpringClient {
  static final String BASE = System.getenv().getOrDefault("TOPSPEED_API",
      "https://top-speed-service-os.vercel.app/api/v1");
  static final HttpClient HTTP = HttpClient.newHttpClient();
  static String get(String path) throws Exception {
    var req = HttpRequest.newBuilder(URI.create(BASE + path))
        .header("X-API-Version", "v1").GET().build();
    return HTTP.send(req, HttpResponse.BodyHandlers.ofString()).body();
  }
  public static String health() throws Exception { return get("/health"); }
  public static String openapi() throws Exception { return get("/openapi.json"); }
  public static String createBooking(String json) throws Exception {
    var req = HttpRequest.newBuilder(URI.create(BASE + "/bookings"))
        .header("X-API-Version", "v1").header("Content-Type", "application/json")
        .header("Idempotency-Key", UUID.randomUUID().toString())
        .POST(HttpRequest.BodyPublishers.ofString(json)).build();
    return HTTP.send(req, HttpResponse.BodyHandlers.ofString()).body();
  }
}
