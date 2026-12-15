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
    {"Kestrel", 16, 24, 6, 32}, {"Siren", 30, 15, 3, 44},
    {"Redwake", 8, 65, 15, 55}, {"Jetty", 40, 12, 2, 52},
    {"Foghorn", 6, 90, 21, 66}, {"Mariner", 24, 29, 5, 42},
    {"Whitecap", 20, 38, 8, 38}, {"Tempest", 54, 14, 3, 70},
    {"Osprey", 10, 74, 14, 46}, {"Riptide", 32, 20, 4, 48},
    {"Sounder", 12, 47, 10, 34}, {"Leviathan", 4, 135, 27, 72}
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
            Reserve[i] = Loaded[i]*5;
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
