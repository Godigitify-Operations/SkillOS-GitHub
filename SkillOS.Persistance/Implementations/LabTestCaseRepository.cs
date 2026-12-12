using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class LabTestCaseRepository : BaseRepository<LabTestCase>, ILabTestCaseRepository
{
    public LabTestCaseRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
