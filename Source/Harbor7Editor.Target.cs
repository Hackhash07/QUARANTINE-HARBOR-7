using UnrealBuildTool;

public class Harbor7EditorTarget : TargetRules
{
    public Harbor7EditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("Harbor7");
    }
}
