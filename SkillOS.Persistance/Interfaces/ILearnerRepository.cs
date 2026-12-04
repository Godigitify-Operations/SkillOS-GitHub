using SkillOS.Domain.User;

namespace SkillOS.Persistance.Interfaces;

public interface ILearnerRepository : IBaseRepository<Learner>
{
    Task<Learner?> CreateOrGetExistingByUserIdAsync(Learner learner, CancellationToken cancellationToken = default);
    void StageUpdate(Learner learner);
}
