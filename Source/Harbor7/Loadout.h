#pragma once
#include <algorithm>
#include <array>

namespace Harbor
{
struct Weapon
{
    const char* Name;
    int Capacity, Damage, Interval, Reload;
};

// Fictional balance values in simulation ticks.
inline constexpr std::array<Weapon, 12> Weapons{{
    {"AR-7 Revenant", 30, 26, 4, 42},
    {"M-90 Butcher", 8, 95, 15, 54},
    {"Dagger .50", 12, 48, 8, 28},
    {"HMG-350 Devastator", 90, 24, 3, 74},
    {"RPG-9 Leviathan", 1, 280, 30, 65},
    {"MX-20 Thunderstorm", 6, 85, 17, 60},
    {"Vanguard Bow", 1, 125, 12, 18},
    {"V-8 Chainsaw", 85, 33, 2, 44},
    {"HELIOS-X", 75, 19, 1, 70},
    {"Mjolnir Rail Cannon", 4, 230, 25, 62},
    {"CERBERUS Minigun", 150, 16, 1, 95},
    {"Blackstar", 2, 490, 48, 90}
}};

struct Loadout
{
    int Slot = 0;
    int NextShot = 0;
    int ReloadEnd = 0;
    int LastShot = -100;
    std::array<int,12> Loaded{}, Reserve{};

    Loadout()
    {
        for (int i = 0; i < 12; ++i)
        {
            Loaded[i] = Weapons[i].Capacity;
            Reserve[i] = i == 11 ? 0 : Loaded[i]*5;
        }
    }

    void Select(int Index, int Tick)
    {
        if (Index < 0 || Index >= 12 || Index == Slot) return;
        Slot = Index;
        ReloadEnd = 0;
        NextShot = std::max(NextShot, Tick+8);
    }

    bool Update(int Tick, bool Fire, bool Reload)
    {
        const auto& Current = Weapons[Slot];
        if (ReloadEnd && Tick >= ReloadEnd)
        {
            const int Transfer = std::min(Current.Capacity-Loaded[Slot], Reserve[Slot]);
            Loaded[Slot] += Transfer;
            Reserve[Slot] -= Transfer;
            ReloadEnd = 0;
        }
        if (Reload && !ReloadEnd && Reserve[Slot] && Loaded[Slot] < Current.Capacity)
            ReloadEnd = Tick + Current.Reload;
        if (!Fire || ReloadEnd || Tick < NextShot || !Loaded[Slot]) return false;
        --Loaded[Slot];
        LastShot = Tick;
        NextShot = Tick + Current.Interval;
        return true;
    }
};
}
