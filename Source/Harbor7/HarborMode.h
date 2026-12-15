#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Encounter.h"
#include "HarborMode.generated.h"

UCLASS()
class AHarborHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};

UCLASS()
class AHarborMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AHarborMode();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    Harbor::Encounter Round;

private:
    UPROPERTY()
    TObjectPtr<UStaticMesh> Marker;

    UPROPERTY()
    TObjectPtr<class UInstancedStaticMeshComponent> Crowd;

    UPROPERTY()
    TObjectPtr<class ADirectionalLight> SkyLightActor;

    UPROPERTY()
    TArray<TObjectPtr<class USkeletalMeshComponent>> CastMeshes;

    void LoadCast(AActor* Display);
    bool CastQueued = false;
    bool HealQueued = false;
    double Elapsed = 0;
    void UpdateMarkers();
};
