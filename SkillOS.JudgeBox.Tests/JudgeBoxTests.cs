using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using SkillOS.JudgeBox.Models;
using SkillOS.JudgeBox.Options;
using SkillOS.JudgeBox.Services;

namespace SkillOS.JudgeBox.Tests;

public sealed class JudgeBoxTests
{
    [Theory]
    [InlineData("python", 71)]
    [InlineData("Python", 71)]
    [InlineData("javascript", 63)]
    [InlineData("typescript", 74)]
    [InlineData("cpp", 54)]
    [InlineData("java", 62)]
    [InlineData("csharp", 51)]
    [InlineData("sql", 82)]
    [InlineData("sqlite", 82)]
    public void LanguageMapper_MapsSupportedLanguages(string language, int expectedId)
    {
        Assert.True(Judge0LanguageMapper.TryGetLanguageId(language, out var id));
        Assert.Equal(expectedId, id);
    }

    [Fact]
    public void LanguageMapper_ReturnsFalseForUnsupportedLanguage()
    {
        Assert.False(Judge0LanguageMapper.TryGetLanguageId("brainfuck", out _));
        Assert.False(Judge0LanguageMapper.TryGetLanguageId("", out _));
    }

    [Fact]
    public void OutputNormalizer_HandlesWhitespaceAndLineEndings()
    {
        var actual = "1|Alice  \r\n2|Bob\r\n\r\n";
        var expected = "1|Alice\n2|Bob";

        Assert.True(OutputNormalizer.AreEqual(actual, expected, ignoreTrailingWhitespace: true));
    }

    [Fact]
    public void OutputNormalizer_IgnoresRowOrderWhenEnabled()
    {
        var actual = "2|Bob\n1|Alice";
        var expected = "1|Alice\n2|Bob";

        Assert.False(OutputNormalizer.AreEqual(actual, expected, ignoreRowOrder: false));
        Assert.True(OutputNormalizer.AreEqual(actual, expected, ignoreRowOrder: true));
    }

    [Fact]
    public async Task RunAsync_PrependsSetupSqlAndDecodesOutput()
    {
        string? capturedSourceBase64 = null;
        string? capturedApiKey = null;

        var handler = new StubHttpMessageHandler(async request =>
        {
            capturedApiKey = request.Headers.GetValues("X-RapidAPI-Key").SingleOrDefault();
            var body = await request.Content!.ReadAsStringAsync();
            using var doc = JsonDocument.Parse(body);
            capturedSourceBase64 = doc.RootElement.GetProperty("source_code").GetString();

            var responsePayload = new
            {
                token = "tok-1",
                stdout = EncodeBase64("Alice\n"),
                stderr = (string?)null,
                compile_output = (string?)null,
                time = "0.012",
                memory = 4096,
                status = new { id = 3, description = "Accepted" }
            };

            return JsonResponse(HttpStatusCode.OK, responsePayload);
        });

        var engine = CreateEngine(handler, apiKey: "test-key");

        var result = await engine.RunAsync(new JudgeRunRequest(
            Language: "sql",
            SourceCode: "SELECT name FROM users;",
            SetupSql: "CREATE TABLE users(name TEXT); INSERT INTO users VALUES ('Alice');"));

        Assert.Equal("test-key", capturedApiKey);
        Assert.Equal(JudgeVerdict.Accepted, result.Verdict);
        Assert.Equal("Alice\n", result.Stdout);
        Assert.Equal(12, result.RuntimeMs);
        Assert.Equal(4096, result.MemoryKb);

        var decodedSource = Encoding.UTF8.GetString(Convert.FromBase64String(capturedSourceBase64!));
        Assert.StartsWith("CREATE TABLE users", decodedSource);
        Assert.EndsWith("SELECT name FROM users;", decodedSource);
    }

    [Fact]
    public async Task RunAsync_ThrowsWhenApiKeyMissing()
    {
        var handler = new StubHttpMessageHandler(_ => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)));
        var engine = CreateEngine(handler, apiKey: "");

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            engine.RunAsync(new JudgeRunRequest("python", "print(1)")));
    }

    [Fact]
    public async Task EvaluateAsync_GradesBatchAndAggregatesScore()
    {
        var callCount = 0;
        var handler = new StubHttpMessageHandler(request =>
        {
            callCount++;
            if (request.Method == HttpMethod.Post)
            {
                return Task.FromResult(JsonResponse(HttpStatusCode.Created, new[]
                {
                    new { token = "t1" },
                    new { token = "t2" }
                }));
            }

            return Task.FromResult(JsonResponse(HttpStatusCode.OK, new
            {
                submissions = new object[]
                {
                    new
                    {
                        token = "t1",
                        stdout = EncodeBase64("3\n"),
                        stderr = (string?)null,
                        compile_output = (string?)null,
                        time = "0.010",
                        memory = 2048,
                        status = new { id = 3, description = "Accepted" }
                    },
                    new
                    {
                        token = "t2",
                        stdout = EncodeBase64("99\n"),
                        stderr = (string?)null,
                        compile_output = (string?)null,
                        time = "0.025",
                        memory = 3072,
                        status = new { id = 3, description = "Accepted" }
                    }
                }
            }));
        });

        var engine = CreateEngine(handler, apiKey: "test-key");

        var result = await engine.EvaluateAsync(new JudgeEvaluateRequest(
            Language: "python",
            SourceCode: "print(int(input()) + int(input()))",
            TestCases:
            [
                new JudgeTestCaseInput("tc1", "1\n2", "3", PointsWeight: 10, IsHidden: false),
                new JudgeTestCaseInput("tc2", "4\n5", "9", PointsWeight: 20, IsHidden: true)
            ]));

        Assert.Equal(2, callCount);
        Assert.Equal(JudgeVerdict.WrongAnswer, result.Verdict);
        Assert.Equal(1, result.PassedCount);
        Assert.Equal(2, result.TotalCount);
        Assert.Equal(10, result.Score);
        Assert.Equal(30, result.MaxScore);
        Assert.Equal(25, result.MaxRuntimeMs);
        Assert.Equal(3072, result.MaxMemoryKb);
        Assert.True(result.Results[0].Passed);
        Assert.Equal("3\n", result.Results[0].ActualOutput);
        Assert.False(result.Results[1].Passed);
        Assert.Equal(JudgeVerdict.WrongAnswer, result.Results[1].Verdict);
        Assert.Null(result.Results[1].ActualOutput);
        Assert.Null(result.Results[1].ErrorOutput);
    }

    [Fact]
    public async Task EvaluateAsync_RejectsTooManyTestCases()
    {
        var handler = new StubHttpMessageHandler(_ => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)));
        var engine = CreateEngine(handler, apiKey: "test-key", maxTestCases: 2);

        var cases = Enumerable.Range(1, 3)
            .Select(i => new JudgeTestCaseInput($"tc{i}", "1", "1"))
            .ToArray();

        await Assert.ThrowsAsync<ArgumentException>(() =>
            engine.EvaluateAsync(new JudgeEvaluateRequest("python", "print(input())", cases)));
    }

    [Fact]
    public async Task RunAsync_RejectsOutOfBoundsCpuMemoryAndSourceSize()
    {
        var handler = new StubHttpMessageHandler(_ => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)));
        var engine = CreateEngine(handler, apiKey: "test-key");

        await Assert.ThrowsAsync<ArgumentException>(() =>
            engine.RunAsync(new JudgeRunRequest("python", "print(1)", CpuTimeLimitSeconds: 99)));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            engine.RunAsync(new JudgeRunRequest("python", "print(1)", MemoryLimitKb: 2_000_000)));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            engine.RunAsync(new JudgeRunRequest("python", new string('a', 100_001))));
    }

    [Fact]
    public async Task EvaluateAsync_RejectsNegativeOrExcessivePointsWeight()
    {
        var handler = new StubHttpMessageHandler(_ => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)));
        var engine = CreateEngine(handler, apiKey: "test-key");

        await Assert.ThrowsAsync<ArgumentException>(() =>
            engine.EvaluateAsync(new JudgeEvaluateRequest(
                "python",
                "print(1)",
                [new JudgeTestCaseInput("tc1", "", "1", PointsWeight: -5)])));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            engine.EvaluateAsync(new JudgeEvaluateRequest(
                "python",
                "print(1)",
                [
                    new JudgeTestCaseInput("tc1", "", "1", PointsWeight: 6000),
                    new JudgeTestCaseInput("tc2", "", "1", PointsWeight: 5000)
                ])));
    }

    private static RapidApiJudge0Engine CreateEngine(
        HttpMessageHandler handler,
        string apiKey,
        int maxTestCases = 25)
    {
        var client = new HttpClient(handler)
        {
            BaseAddress = new Uri("https://judge0-ce.p.rapidapi.com/")
        };

        var options = Microsoft.Extensions.Options.Options.Create(new RapidApiJudge0Options
        {
            ApiKey = apiKey,
            InternalApiKey = "internal-test-key",
            MaxTestCasesPerRequest = maxTestCases,
            PollIntervalMs = 1,
            MaxPollAttempts = 3
        });

        return new RapidApiJudge0Engine(client, options, NullLogger<RapidApiJudge0Engine>.Instance);
    }

    private static string EncodeBase64(string value) =>
        Convert.ToBase64String(Encoding.UTF8.GetBytes(value));

    private static HttpResponseMessage JsonResponse(HttpStatusCode statusCode, object payload) =>
        new(statusCode)
        {
            Content = new StringContent(
                JsonSerializer.Serialize(payload),
                Encoding.UTF8,
                "application/json")
        };

    private sealed class StubHttpMessageHandler : HttpMessageHandler
    {
        private readonly Func<HttpRequestMessage, Task<HttpResponseMessage>> _handler;

        public StubHttpMessageHandler(Func<HttpRequestMessage, Task<HttpResponseMessage>> handler)
        {
            _handler = handler;
        }

        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken) => _handler(request);
    }
}
