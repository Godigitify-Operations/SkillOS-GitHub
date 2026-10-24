using SkillOS.Domain.Common;
using Microsoft.EntityFrameworkCore.Storage;
using System.Data;
using System.Linq.Expressions;

namespace SkillOS.Persistance.Interfaces
{
    public interface IBaseRepository<T> : IDisposable where T : class
    {
        // Transaction methods
        Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);
        Task CommitTransactionAsync(IDbContextTransaction transaction, CancellationToken cancellationToken = default);
        Task RollbackTransactionAsync(IDbContextTransaction transaction, CancellationToken cancellationToken = default);

        // Basic CRUD operations
        Task<T?> GetByIdAsync<TId>(TId id, CancellationToken cancellationToken = default) where TId : struct;
        Task<T?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
        Task<T?> GetByIdAsync(int id, CancellationToken cancellationToken = default);

        Task<T> AddAsync(T entity, CancellationToken cancellationToken = default);
        T Update(T entity);
        Task<T> UpdateAsync(T entity, CancellationToken cancellationToken = default);
        T Delete(T entity);
        Task<T> DeleteAsync(T entity, CancellationToken cancellationToken = default);
        void SaveChanges();
        Task SaveChangesAsync(CancellationToken cancellationToken = default);

        // Bulk operations
        Task<List<T>> BulkAddAsync(List<T> entities, CancellationToken cancellationToken = default);
        Task<List<T>> BulkUpdateAsync(List<T> entities, CancellationToken cancellationToken = default);
        Task<List<T>> BulkDeleteAsync(List<T> entities, CancellationToken cancellationToken = default);

        // Query operations
        IQueryable<T> Get();
        Task<T?> FindFirstAsync(Expression<Func<T, bool>> criteria, CancellationToken cancellationToken = default);
        Task<T?> FindSingleAsync(Expression<Func<T, bool>> criteria, CancellationToken cancellationToken = default);
        Task<List<T>> GetListAsync(Expression<Func<T, bool>>? criteria = null, CancellationToken cancellationToken = default);
        Task<bool> ExistsAsync(Expression<Func<T, bool>> criteria, CancellationToken cancellationToken = default);
        Task<int> GetCountAsync(Expression<Func<T, bool>>? criteria = null, CancellationToken cancellationToken = default);

        // Include operations with improved pagination
        Task<PagedResult<T>?> GetPagedAsync(
            int page = 1,
            int pageSize = 10,
            List<Expression<Func<T, bool>>>? predicate = null,
            Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
            Expression<Func<T, object>>? groupBy = null,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter);

        // Legacy method for backward compatibility
        Task<Tuple<int, List<T>>?> IncludeAsync(
            int? page = null,
            int? pageSize = null,
            List<Expression<Func<T, bool>>>? predicate = null,
            Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
            Expression<Func<T, object>>? groupBy = null,
            bool includePagination = false,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter);

        Task<T?> FindWithIncludesAsync(
            Expression<Func<T, bool>> criteria,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter);

        Task<List<T>> GetListWithIncludesAsync(
            Expression<Func<T, bool>>? criteria = null,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter);

        // Stored procedure execution
        Task<IEnumerable<T>> ExecuteStoredProcedureAsync(string query, object[] sqlParameters, CancellationToken cancellationToken = default);

        // Utility methods
        Func<IQueryable<T>, IOrderedQueryable<T>> GetOrderBy(string orderColumn, string orderType);
        Task<decimal> GetAverageAsync(
            Expression<Func<T, bool>>? criteria = null,
            Expression<Func<T, decimal>> columnSelector = null!,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter);

        // Soft delete support
        Task<T> SoftDeleteAsync(T entity,CancellationToken cancellationToken = default);
        Task<List<T>> BulkSoftDeleteAsync(List<T> entities,CancellationToken cancellationToken = default);
    }
}
