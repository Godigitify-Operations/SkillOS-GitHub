namespace SkillOS.Services.Storage.Models;

/// <summary>
/// The storage-backed properties of an existing blob.
/// </summary>
public record BlobPropertiesResult(long SizeBytes, string ContentType);
