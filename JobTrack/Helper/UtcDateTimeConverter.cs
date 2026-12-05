using System.Text.Json;
using System.Text.Json.Serialization;

namespace JobTrack.Helper;

// all dates leave the API as UTC with a trailing "Z", so JavaScript converts them correctly
public class UtcDateTimeConverter : JsonConverter<DateTime>
{
    public override DateTime Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        => reader.GetDateTime().ToUtc();

    public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options)
        => writer.WriteStringValue(value.ToUtc());
}