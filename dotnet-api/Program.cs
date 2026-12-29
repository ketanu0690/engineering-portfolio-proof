using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrEmpty(port))
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

var app = builder.Build();

var dataPath = Path.Combine(AppContext.BaseDirectory, "drawings.json");
var drawings = JsonSerializer.Deserialize<Drawing[]>(
    await File.ReadAllTextAsync(dataPath), new JsonSerializerOptions(JsonSerializerDefaults.Web))
    ?? throw new InvalidOperationException("The drawings fixture is empty.");

app.MapGet("/", () => Results.Ok(new
{
    name = "ASP.NET Core Drawing Review API",
    data = "Synthetic drawing records",
    health = "/health",
    example = "/api/drawings?status=review&pageSize=2"
}));

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.MapGet("/api/drawings", (string? project, string? status, int? page, int? pageSize) =>
{
    if (status is not (null or "parsed" or "review"))
        return Results.BadRequest(new { error = "Status must be parsed or review." });

    var currentPage = page ?? 1;
    var size = pageSize ?? 20;
    if (currentPage is < 1 or > 10000 || size is < 1 or > 100)
        return Results.BadRequest(new { error = "Use page 1–10000 and pageSize 1–100." });

    var filtered = drawings
        .Where(row => project is null || string.Equals(row.Project, project, StringComparison.OrdinalIgnoreCase))
        .Where(row => status is null || row.Status == status)
        .OrderByDescending(row => row.Date)
        .ThenBy(row => row.Id, StringComparer.Ordinal)
        .ToArray();

    return Results.Ok(new
    {
        page = currentPage,
        pageSize = size,
        total = filtered.Length,
        items = filtered.Skip((currentPage - 1) * size).Take(size)
    });
});

app.MapGet("/api/drawings/{id}", (string id) =>
{
    var drawing = Array.Find(drawings, row => string.Equals(row.Id, id, StringComparison.OrdinalIgnoreCase));
    return drawing is null ? Results.NotFound() : Results.Ok(drawing);
});

app.Run();

internal sealed record Drawing(string Id, string Project, string Sheet, DateOnly Date, string Status, int Fields);
