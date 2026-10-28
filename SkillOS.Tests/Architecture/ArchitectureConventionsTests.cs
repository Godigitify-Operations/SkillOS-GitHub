using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using FastEndpoints;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using SkillOS.Api.Features.Users.Commands.Login;
using SkillOS.Api.Shared.Validation;
using SkillOS.Background.Extensions;
using SkillOS.Domain.Events;
using SkillOS.Domain.User;
using SkillOS.Persistance;
using SkillOS.Services.Errors;
using Xunit;

namespace SkillOS.Tests.Architecture;

public class ArchitectureConventionsTests
{
    private static readonly Assembly ApiAssembly = typeof(SkillOS.Api.Features.Users.Endpoints.LoginEndpoint).Assembly;

    [Fact]
    public void AllValidators_MustInheritFromLocalizedValidatorBase()
    {
        var validatorTypes = ApiAssembly.GetTypes()
            .Where(t => !t.IsAbstract && !t.IsGenericTypeDefinition &&
                        t.GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IValidator<>)))
            .ToList();

        foreach (var validatorType in validatorTypes)
        {
            var inheritsLocalized = IsSubclassOfRawGeneric(typeof(LocalizedValidatorBase<>), validatorType);
            Assert.True(
                inheritsLocalized,
                $"Validator '{validatorType.Name}' must inherit from LocalizedValidatorBase<T> to guarantee error localization.");
        }
    }

    [Fact]
    public void Endpoints_WithValidators_MustInheritFromGenericEndpoint()
    {
        // Discovers all validator target request types
        var validatorTargetTypes = ApiAssembly.GetTypes()
            .Where(t => !t.IsAbstract && !t.IsGenericTypeDefinition)
            .SelectMany(t => t.GetInterfaces()
                .Where(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IValidator<>))
                .Select(i => i.GetGenericArguments()[0]))
            .ToHashSet();

        // Discovers all endpoints inheriting from EndpointWithoutRequest
        var endpointsWithoutRequest = ApiAssembly.GetTypes()
            .Where(t => !t.IsAbstract && IsSubclassOfRawGeneric(typeof(EndpointWithoutRequest<>), t))
            .ToList();

        // If an endpoint is declared without request, it should NOT match any command/request that has a validator
        foreach (var endpoint in endpointsWithoutRequest)
        {
            var endpointName = endpoint.Name.Replace("Endpoint", string.Empty);
            var matchingValidator = validatorTargetTypes.FirstOrDefault(vt =>
                vt.Name.StartsWith(endpointName, StringComparison.OrdinalIgnoreCase));

            Assert.True(
                matchingValidator == null,
                $"Endpoint '{endpoint.Name}' inherits from EndpointWithoutRequest, but a validator exists for '{matchingValidator?.Name}'. " +
                $"FastEndpoints will ignore the validator as dead code. Inherit from Endpoint<{matchingValidator?.Name}, ...> instead.");
        }
    }

    [Fact]
    public void LoginValidator_MustTargetPayloadProperties_NotComputedLoginIdentifier()
    {
        var validator = new LoginValidator();
        var emptyCommand = new LoginCommand();

        var result = validator.Validate(emptyCommand);

        // Validation failures must bind to "Email" or "UserName" so the frontend form inputs can display errors
        var propertyNames = result.Errors.Select(e => e.PropertyName).ToList();

        Assert.DoesNotContain("LoginIdentifier", propertyNames);
        Assert.True(
            propertyNames.Contains("Email") || propertyNames.Contains("UserName"),
            "LoginValidator must validate 'Email' or 'UserName' directly so error properties match the HTTP request payload.");

        // Error code must be localized code VAL_001 / ErrorCodes.Validation.Required
        Assert.All(result.Errors, error =>
        {
            Assert.Equal(ErrorCodes.Validation.Required, error.ErrorCode);
        });
    }

    [Fact]
    public void UserEntity_RefreshToken_MustHaveFilteredDatabaseIndex()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseNpgsql("Host=localhost;Database=test;Username=postgres;Password=test")
            .Options;

        var enqueuer = new StubDomainEventEnqueuer();
        var userContext = new SkillOS.Domain.Common.UserContext();

        using var context = new ApplicationDbContext(options, enqueuer, userContext);
        var entityType = context.Model.FindEntityType(typeof(User));

        Assert.NotNull(entityType);

        var refreshTokenIndex = entityType.GetIndexes()
            .FirstOrDefault(idx => idx.Properties.Any(p => p.Name == nameof(User.RefreshToken)));

        Assert.NotNull(refreshTokenIndex);
        Assert.True(refreshTokenIndex.IsUnique, "RefreshToken index must be unique.");
        Assert.Equal("refresh_token IS NOT NULL", refreshTokenIndex.GetFilter());
    }

    [Fact]
    public void HangfireConfiguration_RegistersWorkerServer_WhenConfigured()
    {
        var servicesOnlyConfig = new ServiceCollection();
        servicesOnlyConfig.AddHangfireConfiguration("Host=localhost;Database=test;Username=postgres;Password=test");

        // Without worker server, no IHostedService exists to process jobs
        var workerCountBefore = servicesOnlyConfig.Count(sd => sd.ServiceType == typeof(IHostedService));
        Assert.Equal(0, workerCountBefore);

        var servicesWithWorker = new ServiceCollection();
        servicesWithWorker.AddHangfireConfiguration("Host=localhost;Database=test;Username=postgres;Password=test");
        servicesWithWorker.AddHangfireWorkerServer();

        // With AddHangfireWorkerServer(), Hangfire registers an IHostedService background worker
        var workerCountAfter = servicesWithWorker.Count(sd => sd.ServiceType == typeof(IHostedService));
        Assert.True(
            workerCountAfter > 0,
            "Hangfire worker server must register an IHostedService background worker so queued jobs execute.");
    }

    private static bool IsSubclassOfRawGeneric(Type generic, Type? toCheck)
    {
        while (toCheck != null && toCheck != typeof(object))
        {
            var cur = toCheck.IsGenericType ? toCheck.GetGenericTypeDefinition() : toCheck;
            if (generic == cur) return true;
            toCheck = toCheck.BaseType;
        }
        return false;
    }

    private class StubDomainEventEnqueuer : IDomainEventEnqueuer
    {
        public void Enqueue(IReadOnlyList<IDomainEvent> events) { }
    }
}
