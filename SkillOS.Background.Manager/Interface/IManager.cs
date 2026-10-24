using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SkillOS.Background.Manager.Interface
{
    public interface IManager
    {
        Task RunJob(string jobName,Dictionary<string,object> data);
    }
}
