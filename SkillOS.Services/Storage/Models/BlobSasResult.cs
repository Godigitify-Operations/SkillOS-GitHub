namespace SkillOS.Services.Storage.Models;

public record BlobSasResult(Uri Url, DateTimeOffset ExpiresAt);
