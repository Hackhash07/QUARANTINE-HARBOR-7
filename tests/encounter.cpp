#include "Encounter.h"
#include <cassert>
#include <iostream>

int main()
{
    using namespace Harbor;
    Encounter Packed;
    Packed.Horde = {{0,0}, {0,0}, {28,34}, {28,34}, {-28,-20}, {-28,-20}};
    Packed.SeparateCrowd();
    assert(Packed.Horde[0].Distance(Packed.Horde[1]) > .05);
    for (auto Agent : Packed.Horde)
        assert(District::Open(Agent.X, Agent.Y));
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
    Run.Map.Route(District::Cell(0,0));
    for (Point P : {Point{0,0}, {-32,-6}, {32,-6}, {-12,55}, {12,55}})
        assert(Run.Map.Next[District::Cell(P.X,P.Y)]>=0);
    assert(!District::Open(15,0) && District::Open(15,34));
    Run.NextHit = 9999;
    for (int i=0; i<60*Encounter::Rate; ++i) Run.Step({});
    assert(Run.Horde.size()==Encounter::Capacity);
    assert(Run.State==Phase::Survive);
    Run.Player = Encounter::Exit;
    for (int i=0; i<4; ++i)
    {
        Run.Step({});
        assert(Run.State==Phase::Survive);
        Run.Vitality[i]=0;
    }
    Run.Step({});
    assert(Run.State==Phase::Extract && Run.Extraction==1);
    Run.Player = {};
    Run.Step({});
    assert(Run.Extraction==0);
    Run.Player = Encounter::Exit;
    for (int i=0; i<Encounter::Evacuation; ++i) Run.Step({});
    assert(Run.State==Phase::Escaped);
    assert(Run.Defeated()==4);
    std::cout << "Five connected districts, 2048 agents, four boss gate passed\n";
    for (int i=0;i<12;++i)
    {
        Encounter Aim;
        Aim.Gear.Select(i,0);
        Aim.Ticks=10;
        Aim.Bosses[0]={0,2};
        Controls Shot;
        Shot.Fire=true;
        Shot.Yaw=3.14;
        Aim.Step({},Shot);
        assert(Aim.Vitality[0]==1800);
        if (Weapons[i].Capacity==1) Aim.Gear.Update(12,false,true);
        Aim.Ticks+=95;
        Shot.Yaw=0;
        Aim.Step({},Shot);
        assert(Aim.Vitality[0]==1800-Weapons[i].Damage);
        Aim.Gear.Update(110,false,true);
        assert(!Aim.Gear.Update(111,true,false));
        Aim.Gear.Update(230,false,false);
        if (i==11)
        {
            assert(Aim.Gear.Loaded[i]==0 && Aim.Gear.Reserve[i]==0);
            continue;
        }
        assert(Aim.Gear.Loaded[i]==Weapons[i].Capacity);
        assert(Aim.Gear.Reserve[i]==Weapons[i].Capacity*5-2);
    }
    std::cout << "12 slots, manual hit and miss, cooldown and reload passed\n";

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
