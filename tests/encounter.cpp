#include "Encounter.h"
#include <cassert>
#include <iostream>

int main()
{
    using namespace Harbor;
    Encounter Packed;
    Packed.Horde = {{0,0}, {0,0}, {28,28}, {28,28}, {-28,-28}, {-28,-28}};
    Packed.SeparateCrowd();
    assert(Packed.Horde[0].Distance(Packed.Horde[1]) > .05);
    for (auto Agent : Packed.Horde)
        assert(std::abs(Agent.X) <= 28 && std::abs(Agent.Y) <= 28);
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

    for (int Slot = 0; Slot < 6; ++Slot)
    {
        Encounter Fight;
        Fight.Health = 60;
        Fight.Selected = Slot;
        Fight.Horde = {{2, 1}, {3, 2}, {22, 21}};
        Fight.Step({}, {true});
        assert(Fight.Energy == 100 - Arsenal[Slot].Cost);
        assert(Fight.Ready[Slot] == 1 + Arsenal[Slot].Delay);
        const int First = Fight.LastCast;
        Fight.Step({}, {true});
        assert(Fight.LastCast == First);
        switch (static_cast<Power>(Slot))
        {
            case Power::Pulse: assert(Fight.Kills == 1); break;
            case Power::Surge:
            case Power::Nova: assert(Fight.Kills == 2); break;
            case Power::Stasis: assert(Fight.Horde.front().X == 2); break;
            case Power::Drain: assert(Fight.Health == 66); break;
            case Power::Ward:
                Fight.Bosses[0] = Fight.Player;
                Fight.Step({});
                assert(Fight.Health == 60);
                break;
        }
    }
    Encounter Trial;
    Trial.Bosses[0] = {1,0};
    Trial.Vitality[0] = 9;
    Trial.Step({}, {true});
    assert(!Trial.Vitality[0] && Trial.Leader == 1 && Trial.Health == 100);
    Trial.Energy = 0;
    Trial.Selected = 5;
    Trial.Health = 55;
    for (int i = 0; i < 12; ++i) Trial.Step({1,0}, {true,true,true});
    assert(Trial.Stamina == 88 && Trial.Kits == 1 && Trial.Health == 95);
    assert(Trial.LastPower == 0);
    Trial.Bosses[1] = Trial.Barriers[1];
    Trial.Step({});
    assert(Trial.Broken[1]);
    Trial.Ticks = 89;
    Trial.Step({});
    assert(Trial.Flash());
    std::cout << "All six powers, survival, coordination, destruction and flash passed\n";
}
