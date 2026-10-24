namespace SkillOS.Services.Storage.Models;

/// <summary>A scoped SAS URL and its expiration time.</summary>
public record BlobSasResult(Uri Url, DateTimeOffset ExpiresAt);
