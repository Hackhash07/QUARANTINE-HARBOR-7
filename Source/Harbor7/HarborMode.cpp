#include "HarborMode.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/Canvas.h"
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
    World->SpawnActor<ADirectionalLight>(FVector::ZeroVector, FRotator(-55, 35, 0));
    AActor* Display = World->SpawnActor<AActor>();
    Crowd = NewObject<UInstancedStaticMeshComponent>(Display);
    Display->SetRootComponent(Crowd);
    Crowd->SetStaticMesh(Marker);
    Crowd->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Crowd->RegisterComponent();
    UpdateMarkers();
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
        UpdateMarkers();
    }
    if (Round.Finished()) return;
    const auto Held = [PC](FKey Key) { return PC->IsInputKeyDown(Key) ? 1.0 : 0.0; };
    const Harbor::Point Input{Held(EKeys::D) - Held(EKeys::A), Held(EKeys::W) - Held(EKeys::S)};
    const double Step = 1.0 / Harbor::Encounter::Rate;
    Elapsed += FMath::Min(DeltaSeconds, .25f);
    if (Elapsed < Step) return;
    while (Elapsed >= Step)
    {
        Round.Step(Input);
        Elapsed -= Step;
    }
    UpdateMarkers();
}

void AHarborMode::UpdateMarkers()
{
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
    for (auto Boss : Round.Bosses) Add(Boss, FVector(2.6, 2.6, 4), 200);
    for (auto Agent : Round.Horde) Add(Agent, FVector(.45, .45, 1.7), 85);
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
    DrawRect(FLinearColor::Black, 0, 0, Canvas->SizeX, 45);
    DrawText(FString::Printf(TEXT("%s    HP %d    Crowd %d    WASD move    R restart"),
        *Objective, Round.Health, int32(Round.Horde.size())), FLinearColor::White, 18, 12, nullptr, 1.3f);
}
