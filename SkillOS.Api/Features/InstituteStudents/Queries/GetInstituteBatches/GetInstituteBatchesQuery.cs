using System;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteStudents.DTOs;

namespace SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteBatches;

public class GetInstituteBatchesQuery : IRequest<ErrorOr<GetInstituteBatchesResponseDto>>
{
    public Guid? UniversityId { get; set; }
}
