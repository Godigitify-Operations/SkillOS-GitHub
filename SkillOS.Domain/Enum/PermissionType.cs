namespace SkillOS.Domain.Enum;

public enum PermissionType
{
   View = 1,
   Add = 2,
   Edit = 3,
   Delete = 4
}
public enum PermissionStatus
{
   Granted = 1,
   Denied = 2
}

public static class PermissionTypeExtensions
{
    public static List<PermissionType> AllPermission = new List<PermissionType> { PermissionType.View, PermissionType.Add, PermissionType.Edit, PermissionType.Delete };
    public static List<PermissionType> ViewOnly = new List<PermissionType> { PermissionType.View };
    public static List<PermissionType> ViewAndAdd = new List<PermissionType> { PermissionType.View, PermissionType.Add };
    public static List<PermissionType> ViewAddEdit = new List<PermissionType> { PermissionType.View, PermissionType.Add, PermissionType.Edit };
}
