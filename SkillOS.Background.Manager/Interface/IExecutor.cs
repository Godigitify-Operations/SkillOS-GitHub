using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SkillOS.Background.Executor.Interface
{
    public interface IExecutor
    {
        Task Execute(Dictionary<string, object> data);
    }
}
