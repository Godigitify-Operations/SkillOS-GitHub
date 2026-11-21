using SkillOS.Domain.Common;
using Mapster;
using SkillOS.Persistance.Extensions;
using SkillOS.Persistance.Interfaces;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Users.Queries.GetAllUsers;

public class GetAllUsersHandler : IRequestHandler<GetAllUsersQuery, ErrorOr<PagedResult<UserResponse>>>
{
    private readonly IUserRepository _userRepository;
    private readonly ILogger<GetAllUsersHandler> _logger;

    public GetAllUsersHandler(
        IUserRepository userRepository,
        ILogger<GetAllUsersHandler> logger)
    {
        _userRepository = userRepository;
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

        // UserRoles is a navigation collection with an extra !IsDeleted condition — a shape
        // reflection can't express — so RoleId stays a hand-written filter. Everything else
        // (Email, UserName, …) resolves through the bag below.
        if (request.Filters != null && request.Filters.TryGetValue("RoleId", out var roleIdStr) && Guid.TryParse(roleIdStr, out var roleId))
            query = query.Where(u => u.UserRoles.Any(ur => ur.RoleId == roleId && !ur.IsDeleted));

        query = query
            .ApplyDynamicFilters(request)
            .ApplyDynamicSort(request, defaultSortBy: "CreatedAt", defaultDirection: "desc");

        // ProjectToType projects the flattened role list (UserMappingConfig) — no Include needed.
        return await query
            .ProjectToType<UserResponse>()
            .ApplyPaginationAsync(request, cancellationToken);
    }
}
