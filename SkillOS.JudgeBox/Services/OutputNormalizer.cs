namespace SkillOS.JudgeBox.Services;

public static class OutputNormalizer
{
    public static string Normalize(string? value, bool ignoreTrailingWhitespace = true)
    {
        if (string.IsNullOrEmpty(value))
        {
            return string.Empty;
        }

        var normalizedLineEndings = value.Replace("\r\n", "\n").Replace('\r', '\n');
        if (!ignoreTrailingWhitespace)
        {
            return normalizedLineEndings;
        }

        var lines = normalizedLineEndings.Split('\n');
        for (var i = 0; i < lines.Length; i++)
        {
            lines[i] = lines[i].TrimEnd();
        }

        return string.Join('\n', lines).TrimEnd('\n');
    }

    public static bool AreEqual(
        string? actual,
        string? expected,
        bool ignoreTrailingWhitespace = true,
        bool ignoreRowOrder = false)
    {
        var normActual = Normalize(actual, ignoreTrailingWhitespace);
        var normExpected = Normalize(expected, ignoreTrailingWhitespace);

        if (!ignoreRowOrder)
        {
            return string.Equals(normActual, normExpected, StringComparison.Ordinal);
        }

        var actualRows = normActual.Split('\n', StringSplitOptions.RemoveEmptyEntries);
        var expectedRows = normExpected.Split('\n', StringSplitOptions.RemoveEmptyEntries);

        if (actualRows.Length != expectedRows.Length)
        {
            return false;
        }

        Array.Sort(actualRows, StringComparer.Ordinal);
        Array.Sort(expectedRows, StringComparer.Ordinal);

        return actualRows.SequenceEqual(expectedRows, StringComparer.Ordinal);
    }
}
