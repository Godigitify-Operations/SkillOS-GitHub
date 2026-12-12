using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Auth.Shared;

internal static class ProfileImageHelper
{
    public const long MaxFileSizeBytes = 5 * 1024 * 1024; // 5 MB

    public static bool TryValidateImage(
        string fileName,
        ReadOnlySpan<byte> header,
        out string contentType,
        out string extension)
    {
        var ext = Path.GetExtension(fileName)?.ToLowerInvariant() ?? string.Empty;
        switch (ext)
        {
            case ".jpg":
            case ".jpeg":
                if (header.Length >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
                {
                    contentType = "image/jpeg";
                    extension = ".jpg";
                    return true;
                }
                break;

            case ".png":
                if (header.Length >= 8
                    && header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47
                    && header[4] == 0x0D && header[5] == 0x0A && header[6] == 0x1A && header[7] == 0x0A)
                {
                    contentType = "image/png";
                    extension = ".png";
                    return true;
                }
                break;

            case ".webp":
                if (header.Length >= 12
                    && header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46
                    && header[8] == 0x57 && header[9] == 0x45 && header[10] == 0x42 && header[11] == 0x50)
                {
                    contentType = "image/webp";
                    extension = ".webp";
                    return true;
                }
                break;
        }

        contentType = string.Empty;
        extension = string.Empty;
        return false;
    }

    public static string BuildBlobKey(Guid userId, string extension)
        => $"profile-images/{userId}/{Guid.NewGuid():N}{extension}";

    public static void ResolveUrl(UserResponse? user, IBlobStorageService blobStorage, string container)
    {
        if (user is null)
        {
            return;
        }

        if (string.IsNullOrWhiteSpace(user.ProfileImageBlobKey) || !blobStorage.IsConfigured)
        {
            user.ProfileImageUrl = null;
            return;
        }

        user.ProfileImageUrl = Uri.TryCreate(user.ProfileImageBlobKey, UriKind.Absolute, out _)
            ? user.ProfileImageBlobKey
            : blobStorage.GenerateReadSasUrl(container, user.ProfileImageBlobKey).Url.ToString();
    }
}
