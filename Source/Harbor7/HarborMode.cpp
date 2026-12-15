#include "HarborMode.h"
#include "Animation/AnimSequence.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/Canvas.h"
#include "Components/LightComponent.h"
#include "Engine/DirectionalLight.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "UObject/ConstructorHelpers.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Harbor7, "Harbor7");

AHarborMode::AHarborMode()
{
    PrimaryActorTick.bCanEverTick = true;
    PrimaryActorTick.bStartWithTickEnabled = true;
    DefaultPawnClass = nullptr;
    HUDClass = AHarborHUD::StaticClass();
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
    Marker = Cube.Object;
}

void AHarborMode::BeginPlay()
{
    Super::BeginPlay();
    UWorld* World = GetWorld();
    ACameraActor* Camera = World->SpawnActor<ACameraActor>(
        FVector(0, 0, 6500), FRotator(-90, 0, 0));
    Camera->GetCameraComponent()->SetProjectionMode(ECameraProjectionMode::Orthographic);
    Camera->GetCameraComponent()->SetOrthoWidth(11600);
    if (APlayerController* PC = World->GetFirstPlayerController())
    {
        PC->bAutoManageActiveCameraTarget = false;
        PC->SetViewTarget(Camera);
    }
    SkyLightActor = World->SpawnActor<ADirectionalLight>(FVector::ZeroVector, FRotator(-55, 35, 0));
    AActor* Display = World->SpawnActor<AActor>();
    Crowd = NewObject<UInstancedStaticMeshComponent>(Display);
    Display->SetRootComponent(Crowd);
    Crowd->SetStaticMesh(Marker);
    Crowd->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Crowd->RegisterComponent();
    LoadCast(Display);
    UpdateMarkers();
}

void AHarborMode::LoadCast(AActor* Display)
{
    // Keep the CPU prototype usable in a clean checkout before FBX import.
    const TCHAR* Names[] = {TEXT("Brineback"), TEXT("Lantern"), TEXT("Undertow"),
                            TEXT("Breakwater"), TEXT("Zombie")};
    for (int i = 0; i < 5; ++i)
    {
        const FString Name = Names[i];
        const FString Folder = i == 4 ? TEXT("/Game/Harbor7/Private/Zombie/") :
            FString::Printf(TEXT("/Game/Harbor7/Cast/%s/"), Names[i]);
        const FString MeshPath = Folder + TEXT("SK_") + Name + TEXT(".SK_") + Name;
        const FString ClipPath = i == 4 ? Folder + TEXT("Walk/A_Walk.A_Walk") :
            Folder + TEXT("A_") + Name + TEXT(".A_") + Name;
        auto* Mesh = LoadObject<USkeletalMesh>(nullptr, *MeshPath, nullptr, LOAD_NoWarn);
        auto* Clip = LoadObject<UAnimSequence>(nullptr, *ClipPath, nullptr, LOAD_NoWarn);
        const int Count = i == 4 ? 24 : 1;
        for (int j = 0; j < Count; ++j)
        {
            if (!Mesh || !Clip || Mesh->GetSkeleton() != Clip->GetSkeleton())
            {
                CastMeshes.Add(nullptr);
                continue;
            }
            auto* Skin = NewObject<USkeletalMeshComponent>(Display);
            Skin->SetSkeletalMesh(Mesh);
            Skin->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Skin->RegisterComponent();
            Skin->PlayAnimation(Clip, true);
            Skin->SetPosition(Clip->GetPlayLength() * j / Count, false);
            CastMeshes.Add(Skin);
        }
    }
}

void AHarborMode::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    APlayerController* PC = GetWorld()->GetFirstPlayerController();
    if (!PC || !Crowd) return;
    if (PC->WasInputKeyJustPressed(EKeys::R))
    {
        Round = Harbor::Encounter{};
        Elapsed = 0;
        CastQueued = HealQueued = false;
        UpdateMarkers();
    }
    if (Round.Finished()) return;
    const auto Held = [PC](FKey Key) { return PC->IsInputKeyDown(Key) ? 1.0 : 0.0; };
    const Harbor::Point Input{Held(EKeys::D) - Held(EKeys::A), Held(EKeys::W) - Held(EKeys::S)};
    const FKey Slots[] = {EKeys::One, EKeys::Two, EKeys::Three, EKeys::Four, EKeys::Five, EKeys::Six};
    for (int i = 0; i < 6; ++i)
        if (PC->WasInputKeyJustPressed(Slots[i])) Round.Selected = i;
    CastQueued |= PC->WasInputKeyJustPressed(EKeys::SpaceBar);
    HealQueued |= PC->WasInputKeyJustPressed(EKeys::H);
    const double Step = 1.0 / Harbor::Encounter::Rate;
    Elapsed += FMath::Min(DeltaSeconds, .25f);
    if (Elapsed < Step) return;
    while (Elapsed >= Step)
    {
        Round.Step(Input, {CastQueued || PC->IsInputKeyDown(EKeys::SpaceBar),
                           PC->IsInputKeyDown(EKeys::LeftShift), HealQueued});
        CastQueued = HealQueued = false;
        Elapsed -= Step;
    }
    UpdateMarkers();
}

void AHarborMode::UpdateMarkers()
{
    if (SkyLightActor)
        SkyLightActor->GetLightComponent()->SetIntensity(Round.Flash() ? 42.f : 5.f);
    TArray<FTransform> Poses;
    Poses.Reserve(10 + Round.Horde.size());
    auto Add = [&Poses](Harbor::Point P, FVector Size, float Height, double Angle = 0)
    {
        Poses.Emplace(FRotator(0, Angle, 0), FVector(P.Y * 100, P.X * 100, Height), Size);
    };
    Add({}, FVector(58, 58, .2), -10);
    Add(Round.Player, FVector(1.3, 1.3, 2), 110, 45);
    Add(Round.Exit, FVector(.4, 4, 1), 50);
    for (double Side : {-1.0, 1.0})
        Add({Side * 1.8, 25}, FVector(2, .4, 1), 50);
    auto Place = [this](int Index, Harbor::Point P, bool Visible)
    {
        auto* Skin = CastMeshes[Index].Get();
        if (!Skin) return false;
        Skin->SetVisibility(Visible);
        if (Visible)
        {
            const FVector Direction(Round.Player.Y - P.Y, Round.Player.X - P.X, 0);
            Skin->SetWorldLocationAndRotation(FVector(P.Y * 100, P.X * 100, 0), Direction.Rotation());
        }
        return true;
    };
    for (int i = 0; i < 4; ++i)
    {
        if (!Place(i, Round.Bosses[i], Round.Vitality[i] > 0) && Round.Vitality[i])
            Add(Round.Bosses[i], FVector(2.6, 2.6, 4), 200, Round.Leader == i ? 45 : 0);
        if (!Round.Broken[i]) Add(Round.Barriers[i], FVector(1.5, 1.5, 1), 50);
    }
    if (Round.LastPower >= 0 && Round.Ticks - Round.LastCast < 5)
    {
        const double Radius = FMath::Max(1.0, Harbor::Arsenal[Round.LastPower].Reach);
        for (int i = 0; i < 36; ++i)
        {
            const double Angle = 2 * PI * i / 36;
            Add({Round.Player.X + Radius * FMath::Cos(Angle), Round.Player.Y + Radius * FMath::Sin(Angle)},
                FVector(.2, .2, .2), 35);
        }
    }
    int Slot = 4;
    for (auto Agent : Round.Horde)
    {
        if (Slot < CastMeshes.Num() && Agent.Distance(Round.Player) < 12 &&
            Place(Slot++, Agent, true)) continue;
        Add(Agent, FVector(.45, .45, 1.7), 85);
    }
    while (Slot < CastMeshes.Num()) Place(Slot++, {}, false);
    if (Crowd->GetInstanceCount() > Poses.Num()) Crowd->ClearInstances();
    while (Crowd->GetInstanceCount() < Poses.Num())
        Crowd->AddInstance(Poses[Crowd->GetInstanceCount()]);
    Crowd->BatchUpdateInstancesTransforms(0, Poses, false, true, true);
}

void AHarborHUD::DrawHUD()
{
    Super::DrawHUD();
    const auto* Mode = GetWorld()->GetAuthGameMode<AHarborMode>();
    if (!Mode || !Canvas) return;
    const auto& Round = Mode->Round;
    FString Objective;
    switch (Round.State)
    {
        case Harbor::Phase::Survive:
            Objective = FString::Printf(TEXT("Survive %d s"), 60 - Round.Ticks / 30);
            break;
        case Harbor::Phase::Extract: Objective = TEXT("Reach the north gate"); break;
        case Harbor::Phase::Lost: Objective = TEXT("Overrun"); break;
        case Harbor::Phase::Escaped: Objective = TEXT("Evacuated"); break;
    }
    const float W = Canvas->SizeX;
    const float H = Canvas->SizeY;
    const float Scale = FMath::Clamp(W / 1100.f, .55f, 1.5f);
    const FLinearColor Accent(.17f,.91f,.79f);
    const FLinearColor Panel(.008f,.022f,.033f,.92f);
    DrawRect(Panel, 0, 0, W, 64*Scale);
    DrawText(FString::Printf(TEXT("HARBOR 07    %s    HP %d    Energy %d    Stamina %d    Kits %d    Cleared %d"),
        *Objective, Round.Health, Round.Energy, Round.Stamina, Round.Kits, Round.Kills),
        Accent, 16*Scale, 8*Scale, nullptr, Scale*1.2f);
    const TCHAR* Names[] = {TEXT("Brineback"), TEXT("Lantern"), TEXT("Undertow"), TEXT("Breakwater")};
    for (int i = 0; i < 4; ++i)
    {
        DrawText(FString::Printf(TEXT("%s %d"), Names[i], Round.Vitality[i]),
            Round.Leader == i && Round.Vitality[i] ? FLinearColor::Yellow : FLinearColor::White,
            16*Scale + W*i/4, 36*Scale, nullptr, Scale);
    }
    DrawRect(Panel, 0, H-70*Scale, W, 70*Scale);
    for (int i = 0; i < 6; ++i)
    {
        const auto& Skill = Harbor::Arsenal[i];
        const int Delay = FMath::Max(0, Round.Ready[i]-Round.Ticks);
        const FString Status = Delay ? FString::Printf(TEXT("%.1fs"), Delay/30.f) :
            FString::Printf(TEXT("%d EN"), Skill.Cost);
        DrawText(FString::Printf(TEXT("%d  %s  %s"), i+1, UTF8_TO_TCHAR(Skill.Name), *Status),
            Round.Selected == i ? Accent : FLinearColor::White, 10*Scale + W*i/6,
            H-57*Scale, nullptr, Scale);
    }
    DrawText(TEXT("WASD  Move     Shift  Sprint     Space  Cast     H  Heal     R  Restart"),
        FLinearColor::White, 10*Scale, H-28*Scale, nullptr, Scale);
}
