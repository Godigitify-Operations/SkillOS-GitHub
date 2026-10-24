using SkillOS.Persistance;
using SkillOS.Domain.Base;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using System.Data;
using System.Linq.Expressions;
using System.Reflection;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations
{
    public class BaseRepository<T> : IBaseRepository<T> where T : class
    {
        protected readonly ApplicationDbContext context;
        private readonly DbSet<T> entities;
        private readonly UserContext _userContext;
        private bool _disposed = false;

        public BaseRepository(ApplicationDbContext context,UserContext userContext)
        {
            this.context = context ?? throw new ArgumentNullException(nameof(context));
            this.entities = this.context.Set<T>();
            this._userContext = userContext;
        }

        #region Transaction Methods

        public async Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
        {
            return await context.Database.BeginTransactionAsync(cancellationToken).ConfigureAwait(false);
        }

        public async Task CommitTransactionAsync(IDbContextTransaction transaction, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(transaction);
            await transaction.CommitAsync(cancellationToken).ConfigureAwait(false);
        }

        public async Task RollbackTransactionAsync(IDbContextTransaction transaction, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(transaction);
            await transaction.RollbackAsync(cancellationToken).ConfigureAwait(false);
        }

        #endregion

        #region Basic CRUD Operations

        public async Task<T?> GetByIdAsync<TId>(TId id, CancellationToken cancellationToken = default) where TId : struct
        {
            return await entities.FindAsync(new object[] { id }, cancellationToken).ConfigureAwait(false);
        }

        public async Task<T?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        {
            return await entities.FindAsync(new object[] { id }, cancellationToken).ConfigureAwait(false);
        }

        public async Task<T?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
        {
            return await entities.FindAsync(new object[] { id }, cancellationToken).ConfigureAwait(false);
        }

        public async Task<T> AddAsync(T entity, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(entity);

            SetAuditFields(entity,isUpdate: false);
            await entities.AddAsync(entity, cancellationToken).ConfigureAwait(false);
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            return entity;
        }

        public T Update(T entity)
        {
            ArgumentNullException.ThrowIfNull(entity);

            SetAuditFields(entity, isUpdate: true);
            entities.Update(entity);
            context.SaveChanges();
            return entity;
        }

        public async Task<T> UpdateAsync(T entity,CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(entity);

            SetAuditFields(entity, isUpdate: true);
            entities.Update(entity);
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            return entity;
        }

        public T Delete(T entity)
        {
            ArgumentNullException.ThrowIfNull(entity);
            entities.Remove(entity);
            context.SaveChanges();
            return entity;
        }

        public async Task<T> DeleteAsync(T entity, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(entity);
            entities.Remove(entity);
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            return entity;
        }

        public void SaveChanges()
        {
            context.SaveChanges();
        }

        public async Task SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        }

        #endregion

        #region Bulk Operations

        public async Task<List<T>> BulkAddAsync(List<T> entities,CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(entities);

            foreach (var entity in entities)
            {
                SetAuditFields(entity, isUpdate: false);
            }

            await this.entities.AddRangeAsync(entities, cancellationToken).ConfigureAwait(false);
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            return entities;
        }

        public async Task<List<T>> BulkUpdateAsync(List<T> entities, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(entities);

            foreach (var entity in entities)
            {
                SetAuditFields(entity, isUpdate: true);
            }

            this.entities.UpdateRange(entities);
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            return entities;
        }

        public async Task<List<T>> BulkDeleteAsync(List<T> entities, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(entities);
            this.entities.RemoveRange(entities);
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            context.ChangeTracker.Clear();
            return entities;
        }

        #endregion

        #region Query Operations

        public IQueryable<T> Get()
        {
            return context.Set<T>().AsNoTracking();
        }

        public async Task<T?> FindFirstAsync(Expression<Func<T, bool>> criteria, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(criteria);
            return await entities.FirstOrDefaultAsync(criteria, cancellationToken).ConfigureAwait(false);
        }

        public async Task<T?> FindSingleAsync(Expression<Func<T, bool>> criteria, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(criteria);
            return await entities.SingleOrDefaultAsync(criteria, cancellationToken).ConfigureAwait(false);
        }

        public async Task<List<T>> GetListAsync(Expression<Func<T, bool>>? criteria = null, CancellationToken cancellationToken = default)
        {
            context.ChangeTracker.Clear();
            
            if (criteria == null)
            {
                return await entities.AsNoTracking().ToListAsync(cancellationToken).ConfigureAwait(false);
            }
            
            return await entities.Where(criteria).AsNoTracking().ToListAsync(cancellationToken).ConfigureAwait(false);
        }

        public async Task<bool> ExistsAsync(Expression<Func<T, bool>> criteria, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(criteria);
            return await entities.AnyAsync(criteria, cancellationToken).ConfigureAwait(false);
        }

        public async Task<int> GetCountAsync(Expression<Func<T, bool>>? criteria = null, CancellationToken cancellationToken = default)
        {
            if (criteria == null)
            {
                return await entities.CountAsync(cancellationToken).ConfigureAwait(false);
            }
            
            return await entities.CountAsync(criteria, cancellationToken).ConfigureAwait(false);
        }

        #endregion

        #region Include Operations

        public async Task<PagedResult<T>?> GetPagedAsync(
            int page = 1,
            int pageSize = 10,
            List<Expression<Func<T, bool>>>? predicate = null,
            Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
            Expression<Func<T, object>>? groupBy = null,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter)
        {
            if (page < 1) page = 1;
            if (pageSize < 1) pageSize = 10;

            IQueryable<T> query = context.Set<T>();

            // Apply includes
            if (includeFilter?.Length > 0)
            {
                query = includeFilter.Aggregate(query, (current, include) => current.Include(include));
            }

            // Apply predicates
            if (predicate?.Count > 0)
            {
                foreach (var pred in predicate)
                {
                    query = query.Where(pred);
                }
            }

            // Apply ordering
            if (orderBy != null)
            {
                query = orderBy(query);
            }

            // Apply grouping
            if (groupBy != null)
            {
                query = query.GroupBy(groupBy).SelectMany(x => x);
            }

            // Get total count
            var totalCount = await query.AsNoTracking().CountAsync(cancellationToken).ConfigureAwait(false);

            // Apply pagination
            var skip = (page - 1) * pageSize;
            var items = await query.AsNoTracking()
                .Skip(skip)
                .Take(pageSize)
                .ToListAsync(cancellationToken)
                .ConfigureAwait(false);

            return new PagedResult<T>
            {
                TotalCount = totalCount,
                Items = items,
                Page = page,
                PageSize = pageSize
            };
        }

        public async Task<Tuple<int, List<T>>?> IncludeAsync(
            int? page = null,
            int? pageSize = null,
            List<Expression<Func<T, bool>>>? predicate = null,
            Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
            Expression<Func<T, object>>? groupBy = null,
            bool includePagination = false,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter)
        {
            IQueryable<T> query = context.Set<T>();

            if (includeFilter?.Length > 0)
            {
                query = includeFilter.Aggregate(query, (current, include) => current.Include(include));
            }

            if (predicate?.Count > 0)
            {
                foreach (var pred in predicate)
                {
                    query = query.Where(pred);
                }
            }

            if (orderBy != null)
            {
                query = orderBy(query);
            }

            if (groupBy != null)
            {
                query = query.GroupBy(groupBy).SelectMany(x => x);
            }

            var count = 0;
            var shouldPaginate = page.HasValue && pageSize.HasValue && page > 0 && pageSize > 0;

            if (shouldPaginate || includePagination)
            {
                count = await query.AsNoTracking().CountAsync(cancellationToken).ConfigureAwait(false);

                if (shouldPaginate)
                {
                    var skip = (page!.Value - 1) * pageSize!.Value;
                    query = query.Skip(skip).Take(pageSize.Value);
                }
            }

            var listData = await query.AsNoTracking().ToListAsync(cancellationToken).ConfigureAwait(false);
            return listData.Count == 0 ? null : new Tuple<int, List<T>>(count, listData);
        }

        public async Task<T?> FindWithIncludesAsync(
            Expression<Func<T, bool>> criteria,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter)
        {
            ArgumentNullException.ThrowIfNull(criteria);

            try
            {
                IQueryable<T> query = context.Set<T>();

                if (includeFilter?.Length > 0)
                {
                    query = includeFilter.Aggregate(query, (current, include) => current.Include(include));
                }

                return await query.SingleOrDefaultAsync(criteria, cancellationToken).ConfigureAwait(false);
            }
            catch (Exception ex)
            {
                throw new InvalidOperationException($"Error finding entity with includes: {ex.Message}", ex);
            }
        }

        public async Task<List<T>> GetListWithIncludesAsync(
            Expression<Func<T, bool>>? criteria = null,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter)
        {
            IQueryable<T> query = context.Set<T>();

            if (includeFilter?.Length > 0)
            {
                query = includeFilter.Aggregate(query, (current, include) => current.Include(include));
            }

            if (criteria != null)
            {
                query = query.Where(criteria);
            }

            return await query.AsNoTracking().ToListAsync(cancellationToken).ConfigureAwait(false);
        }

        #endregion

        #region Stored Procedure Execution

        public async Task<IEnumerable<T>> ExecuteStoredProcedureAsync(string query, object[] sqlParameters, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(query);
            ArgumentNullException.ThrowIfNull(sqlParameters);

            return await context.Set<T>().FromSqlRaw(query, sqlParameters).ToListAsync(cancellationToken).ConfigureAwait(false);
        }

        #endregion

        #region Utility Methods

        public Func<IQueryable<T>, IOrderedQueryable<T>> GetOrderBy(string orderColumn, string orderType)
        {
            ArgumentException.ThrowIfNullOrEmpty(orderColumn);
            ArgumentException.ThrowIfNullOrEmpty(orderType);

            Type type = typeof(T);
            ParameterExpression arg = Expression.Parameter(type, "x");

            List<Expression> orderExpressions = new List<Expression>();
            string[] columns = orderColumn.Split(',');
            Type columnType = type;

            foreach (var column in columns)
            {
                string[] props = column.Split('.');
                Expression expr = arg;
                Type currentType = type;

                foreach (string prop in props)
                {
                    PropertyInfo? pi = currentType.GetProperty(prop, BindingFlags.IgnoreCase | BindingFlags.Public | BindingFlags.Instance);
                    if (pi == null)
                    {
                        throw new ArgumentException($"Property '{prop}' not found on type '{currentType.Name}'", nameof(orderColumn));
                    }
                    expr = Expression.Property(expr, pi);
                    currentType = pi.PropertyType;
                    columnType = pi.PropertyType;
                }
                orderExpressions.Add(expr);
            }

            Expression? concatExpression = null;
            foreach (var expr in orderExpressions)
            {
                if (concatExpression == null)
                {
                    concatExpression = expr;
                }
                else
                {
                    var separator = Expression.Constant(", ");
                    concatExpression = Expression.Call(
                        typeof(string).GetMethod("Concat", new Type[] { typeof(string), typeof(string), typeof(string) })!,
                        concatExpression, separator, expr);
                }
            }

            LambdaExpression lambda = Expression.Lambda(concatExpression!, arg);
            string methodName = orderType.ToLowerInvariant() == "asc" ? "OrderBy" : "OrderByDescending";

            ParameterExpression argQueryable = Expression.Parameter(typeof(IQueryable<T>), "p");
            MethodCallExpression resultExp =
                Expression.Call(typeof(Queryable), methodName, new Type[] { typeof(T), columnType }, argQueryable, Expression.Quote(lambda));

            var finalLambda = Expression.Lambda(resultExp, argQueryable);
            return (Func<IQueryable<T>, IOrderedQueryable<T>>)finalLambda.Compile();
        }

        public async Task<decimal> GetAverageAsync(
            Expression<Func<T, bool>>? criteria = null,
            Expression<Func<T, decimal>> columnSelector = null!,
            CancellationToken cancellationToken = default,
            params Expression<Func<T, object>>[] includeFilter)
        {
            ArgumentNullException.ThrowIfNull(columnSelector);

            IQueryable<T> query = context.Set<T>();

            if (includeFilter?.Length > 0)
            {
                query = includeFilter.Aggregate(query, (current, include) => current.Include(include));
            }

            if (criteria == null)
            {
                return await query.AsNoTracking().AverageAsync(columnSelector, cancellationToken).ConfigureAwait(false);
            }

            return await query.AsNoTracking().Where(criteria).AverageAsync(columnSelector, cancellationToken).ConfigureAwait(false);
        }

        #endregion

        #region Soft Delete Support

        public async Task<T> SoftDeleteAsync(T entity, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(entity);

            if (entity is AuditableBase auditable)
                auditable.IsDeleted = true;

            SetAuditFields(entity, isUpdate: true);
            entities.Update(entity);
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            return entity;
        }

        public async Task<List<T>> BulkSoftDeleteAsync(List<T> entities, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(entities);

            foreach (var entity in entities)
            {
                if (entity is AuditableBase auditable)
                    auditable.IsDeleted = true;

                SetAuditFields(entity, isUpdate: true);
            }

            this.entities.UpdateRange(entities);
            await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            return entities;
        }

        #endregion

        #region Private Helper Methods

        private void SetAuditFields(T entity,bool isUpdate)
        {
            if (entity is AuditableBase auditableEntity)
            {
                if (isUpdate)
                {
                    auditableEntity.UpdatedAt = DateTime.UtcNow;
                    if (_userContext.Id!=Guid.Empty)
                        auditableEntity.UpdatedBy = _userContext.Id;    
                }
                else
                {
                    auditableEntity.CreatedAt = DateTime.UtcNow;    
                    auditableEntity.UpdatedAt = DateTime.UtcNow;
                    if (_userContext.Id!=Guid.Empty)
                        auditableEntity.CreatedBy = _userContext.Id;
                }
            }
        }

        #endregion

        #region IDisposable Implementation

        public void Dispose()
        {
            Dispose(true);
            GC.SuppressFinalize(this);
        }

        protected virtual void Dispose(bool disposing)
        {
            if (!_disposed && disposing)
            {
                context?.Dispose();
            }
            _disposed = true;
        }

        #endregion
    }
}
