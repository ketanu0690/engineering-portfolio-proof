using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls(Environment.GetEnvironmentVariable("PAYMENT_DEMO_URL") ?? "http://127.0.0.1:5099");
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 64 * 1024);
var app = builder.Build();
var startup = Guid.NewGuid().ToString("N")[..8];
var store = new PaymentStore(Environment.GetEnvironmentVariable("PAYMENT_DEMO_STATE") ?? "data/payment-demo.json");
var key = Encoding.UTF8.GetBytes(Environment.GetEnvironmentVariable("PAYMENT_DEMO_SECRET") ?? "sample-only-local-processor-key");
const string sampleId = "evt_demo_001";
const string body = """{"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_demo_17","order_id":"order_demo_42","amount":20000,"currency":"INR","status":"captured"}}}}""";

app.UseDefaultFiles();
app.UseStaticFiles();
app.MapGet("/api/state", async () => Results.Json(new { startup, order = await store.Read() }));
app.MapPost("/api/demo/deliver", () => Deliver(Encoding.UTF8.GetBytes(body),
    Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(body))), sampleId));
app.MapPost("/api/webhooks", async (HttpRequest request) =>
{
    using var raw = new MemoryStream();
    await request.Body.CopyToAsync(raw, request.HttpContext.RequestAborted);
    return await Deliver(raw.ToArray(), request.Headers["X-Razorpay-Signature"].ToString(),
        request.Headers["X-Razorpay-Event-Id"].ToString());
});
app.Run();

async Task<IResult> Deliver(byte[] raw, string signature, string eventId)
{
    if (signature.Length != 64 || !Regex.IsMatch(signature, "\\A[0-9a-f]{64}\\z", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)
        || !CryptographicOperations.FixedTimeEquals(Convert.FromHexString(signature), HMACSHA256.HashData(key, raw)))
        return Results.Unauthorized();
    if (string.IsNullOrWhiteSpace(eventId) || eventId.Length > 128)
        return Results.BadRequest(new { outcome = "Invalid event ID" });

    var incoming = Parse(raw);
    if (incoming == null) return Results.BadRequest(new { outcome = "Unsupported or invalid payment event" });
    var (outcome, order) = await store.Apply(eventId, incoming);
    return Results.Json(new { startup, eventId, outcome, order },
        statusCode: outcome == "Review required" ? 422 : 200);
}

static Payment? Parse(byte[] raw)
{
    try
    {
        using var json = JsonDocument.Parse(raw);
        var root = json.RootElement;
        if (root.GetProperty("event").GetString() != "payment.captured") return null;
        var entity = root.GetProperty("payload").GetProperty("payment").GetProperty("entity");
        var id = entity.GetProperty("id").GetString();
        var orderId = entity.GetProperty("order_id").GetString();
        var currency = entity.GetProperty("currency").GetString();
        if (string.IsNullOrWhiteSpace(id) || id.Length > 128 || orderId == null || currency == null
            || entity.GetProperty("status").GetString() != "captured") return null;
        return new Payment(id, orderId, entity.GetProperty("amount").GetInt32(), currency);
    }
    catch (Exception error) when (error is JsonException or KeyNotFoundException or InvalidOperationException or FormatException)
    { return null; }
}

sealed record Payment(string Id, string OrderId, int Amount, string Currency);
sealed record Order(string Id, int Amount, string Currency, string Status, string? PaymentId, int Updates,
    Dictionary<string, string> Events);

sealed class PaymentStore(string path)
{
    private readonly string _path = Path.GetFullPath(path);
    private readonly SemaphoreSlim _gate = new(1);

    public async Task<Order> Read()
    {
        await _gate.WaitAsync();
        try { return Load(); }
        finally { _gate.Release(); }
    }

    public async Task<(string Outcome, Order Order)> Apply(string eventId, Payment payment)
    {
        await _gate.WaitAsync();
        try
        {
            var order = Load();
            if (payment.OrderId != order.Id || payment.Amount != order.Amount || payment.Currency != order.Currency)
                return ("Review required", order);
            if (order.Events.TryGetValue(eventId, out var recordedPayment))
                return (recordedPayment == payment.Id ? "Duplicate ignored" : "Review required", order);
            if (order.PaymentId is not null && order.PaymentId != payment.Id)
                return ("Review required", order);
            var alreadyPaid = order.Status == "Paid";
            var next = order with
            {
                Status = "Paid",
                PaymentId = payment.Id,
                Updates = alreadyPaid ? order.Updates : order.Updates + 1,
                Events = new(order.Events) { [eventId] = payment.Id }
            };
            Persist(next);
            return (alreadyPaid ? "Payment already recorded" : "Payment applied", next);
        }
        finally { _gate.Release(); }
    }

    private Order Load()
    {
        if (!File.Exists(_path)) return new("order_demo_42", 20000, "INR", "Pending", null, 0, new());
        using var stream = File.OpenRead(_path);
        return JsonSerializer.Deserialize<Order>(stream) ?? throw new IOException("Unable to load order state.");
    }

    private void Persist(Order order)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
        var staged = _path + ".next";
        using (var stream = new FileStream(staged, FileMode.Create))
        {
            JsonSerializer.Serialize(stream, order);
            stream.Flush(flushToDisk: true);
        }
        File.Move(staged, _path, overwrite: true);
    }
}
