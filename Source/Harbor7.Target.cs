using UnrealBuildTool;

public class Harbor7Target : TargetRules
{
    public Harbor7Target(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        ExtraModuleNames.Add("Harbor7");
    }
}
