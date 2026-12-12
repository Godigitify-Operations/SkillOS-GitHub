using SkillOS.Domain.Common;
using Mapster;
using SkillOS.Persistance.Extensions;
using SkillOS.Persistance.Interfaces;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Users.Queries.GetAllUsers;

public class GetAllUsersHandler : IRequestHandler<GetAllUsersQuery, ErrorOr<PagedResult<UserResponse>>>
{
    private readonly IUserRepository _userRepository;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _privateContainer;
    private readonly ILogger<GetAllUsersHandler> _logger;

    public GetAllUsersHandler(
        IUserRepository userRepository,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        ILogger<GetAllUsersHandler> logger)
    {
        _userRepository = userRepository;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _logger = logger;
    }

    public async Task<ErrorOr<PagedResult<UserResponse>>> Handle(GetAllUsersQuery request, CancellationToken cancellationToken)
    {
        var query = _userRepository.Get().ApplyGlobalFilters(request);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.ToLower();
            query = query.Where(u =>
                u.UserName.ToLower().Contains(search) ||
                (u.Email != null && u.Email.ToLower().Contains(search)) ||
                (u.Phone != null && u.Phone.Contains(search)));
        }

        // RoleId needs the !IsDeleted join condition, which the reflective filter can't express.
        if (request.Filters != null && request.Filters.TryGetValue("RoleId", out var roleIdStr) && Guid.TryParse(roleIdStr, out var roleId))
            query = query.Where(u => u.UserRoles.Any(ur => ur.RoleId == roleId && !ur.IsDeleted));

        query = query
            .ApplyDynamicFilters(request)
            .ApplyDynamicSort(request, defaultSortBy: "CreatedAt", defaultDirection: "desc");

        var result = await query
            .ProjectToType<UserResponse>()
            .ApplyPaginationAsync(request, cancellationToken);

        foreach (var user in result.Items)
        {
            ProfileImageHelper.ResolveUrl(user, _blobStorage, _privateContainer);
        }

        return result;
    }
}
