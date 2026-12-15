#include "Encounter.h"
#include <cassert>
#include <iostream>

int main()
{
    using namespace Harbor;
    Encounter Idle;
    const auto Start = Idle.Bosses;
    Idle.Step({1, 1});
    assert(std::abs(Idle.Player.Distance({}) - .2) < 1e-8);
    for (int Index = 0; Index < 4; ++Index)
        assert(Idle.Bosses[Index].Distance(Start[Index]) > 0);
    while (!Idle.Finished() && Idle.Ticks < 2000) Idle.Step({});
    assert(Idle.State == Phase::Lost);
    const int End = Idle.Ticks;
    Idle.Step({1, 0});
    assert(Idle.Ticks == End);

    Encounter Run;
    // Circle the quay and head north once the extraction zone opens.
    while (Run.Ticks < Encounter::Duration && !Run.Finished())
    {
        const double Angle = Run.Ticks * 6.0 / (20 * Encounter::Rate);
        Run.Step({20 * std::cos(Angle) - Run.Player.X, 20 * std::sin(Angle) - Run.Player.Y});
    }
    assert(Run.State == Phase::Extract);
    assert(Run.Horde.size() == Encounter::Capacity);
    for (int Tick = 0; Tick < 400 && !Run.Finished(); ++Tick)
        Run.Step({-Run.Player.X, 26 - Run.Player.Y});
    assert(Run.State == Phase::Escaped);
    std::cout << Run.Horde.size() << " agents, 4 bosses, escape at tick " << Run.Ticks << '\n';
}
