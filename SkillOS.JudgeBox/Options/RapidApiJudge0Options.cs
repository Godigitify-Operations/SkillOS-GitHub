namespace SkillOS.JudgeBox.Options;

public sealed class RapidApiJudge0Options
{
    public const string SectionName = "RapidApi:Judge0";

    public string BaseUrl { get; set; } = "https://judge0-ce.p.rapidapi.com";
    public string Host { get; set; } = "judge0-ce.p.rapidapi.com";
    public string ApiKey { get; set; } = string.Empty;

    /// <summary>
    /// Required shared secret in X-JudgeBox-Key for trusted callers such as SkillOS.Api.
    /// </summary>
    public string InternalApiKey { get; set; } = string.Empty;

    public double DefaultCpuTimeLimitSeconds { get; set; } = 5.0;
    public int DefaultMemoryLimitKb { get; set; } = 128000;
    public double MaxCpuTimeLimitSeconds { get; set; } = 10.0;
    public int MaxMemoryLimitKb { get; set; } = 512000;
    public int MaxSourceCodeLength { get; set; } = 100000;
    public int MaxStdinLength { get; set; } = 65536;
    public int MaxTestCaseTextLength { get; set; } = 4096;
    public int MaxSetupSqlLength { get; set; } = 65536;
    public int MaxTestCasesPerRequest { get; set; } = 50;
    public int MaxTotalPointsWeight { get; set; } = 10000;
    public int RateLimitPermitLimit { get; set; } = 60;
    public int ContestRateLimitPermitLimit { get; set; } = 600;
    public int PracticeRateLimitPermitLimit { get; set; } = 120;
    public int RateLimitWindowSeconds { get; set; } = 60;
    public int PollIntervalMs { get; set; } = 500;
    public int MaxPollAttempts { get; set; } = 30;
    public int MaxBatchSize { get; set; } = 20;
}
