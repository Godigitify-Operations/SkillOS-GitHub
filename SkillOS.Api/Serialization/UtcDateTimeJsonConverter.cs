using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SkillOS.Api.Serialization;

/// <summary>
/// Normalizes DateTime values to UTC at the API boundary.
/// Inbound: strings carrying an offset (…Z or ±hh:mm) are converted to UTC; naked strings with no
/// offset are assumed to already be UTC — the frontend contract is to always send UTC. This guarantees
/// every DateTime reaches the persistence layer with Kind=Utc regardless of how the client formatted it.
/// Outbound: always written with a 'Z' suffix so the browser can render it in local time unambiguously.
/// </summary>
public sealed class UtcDateTimeJsonConverter : JsonConverter<DateTime>
{
    public override DateTime Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var raw = reader.GetString()
            ?? throw new JsonException("Expected an ISO-8601 date-time string.");

        var utc = DateTimeOffset.Parse(
            raw, CultureInfo.InvariantCulture,
            DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal);

        return utc.UtcDateTime;
    }

    public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options)
        => writer.WriteStringValue(ToUtc(value));

    internal static DateTime ToUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc   => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _                  => DateTime.SpecifyKind(value, DateTimeKind.Utc),
    };
}

/// <summary>Nullable counterpart of <see cref="UtcDateTimeJsonConverter"/>.</summary>
public sealed class UtcNullableDateTimeJsonConverter : JsonConverter<DateTime?>
{
    public override DateTime? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.Null)
            return null;

        var raw = reader.GetString();
        if (string.IsNullOrWhiteSpace(raw))
            return null;

        var utc = DateTimeOffset.Parse(
            raw, CultureInfo.InvariantCulture,
            DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal);

        return utc.UtcDateTime;
    }

    public override void Write(Utf8JsonWriter writer, DateTime? value, JsonSerializerOptions options)
    {
        if (value is null)
            writer.WriteNullValue();
        else
            writer.WriteStringValue(UtcDateTimeJsonConverter.ToUtc(value.Value));
    }
}
