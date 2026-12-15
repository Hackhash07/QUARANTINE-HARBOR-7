#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <vector>

namespace Harbor
{
struct Point
{
    double X = 0;
    double Y = 0;

    double Distance(Point Other) const
    {
        return std::hypot(X - Other.X, Y - Other.Y);
    }

    void Approach(Point Goal, double Travel)
    {
        const double DistanceLeft = Distance(Goal);
        if (DistanceLeft > 0)
        {
            const double Fraction = std::min(Travel / DistanceLeft, 1.0);
            X += Fraction * (Goal.X - X);
            Y += Fraction * (Goal.Y - Y);
        }
    }
};

enum class Phase { Survive, Extract, Escaped, Lost };

enum class Power { Pulse, Surge, Stasis, Ward, Drain, Nova };

struct Ability
{
    const char* Name;
    int Cost;
    int Delay;
    double Reach;
    int Damage;
};

inline constexpr std::array<Ability, 6> Arsenal{{
    {"Pulse", 0, 7, 16, 9}, {"Surge", 12, 14, 6, 18},
    {"Stasis", 30, 90, 10, 0}, {"Ward", 25, 150, 0, 0},
    {"Drain", 20, 45, 8, 16}, {"Nova", 65, 180, 15, 48}
}};

struct Controls
{
    bool Cast = false;
    bool Sprint = false;
    bool Heal = false;
};

// Distances in metres. Each tick represents 1/30 second of game time.
struct Encounter
{
    static constexpr int Rate = 30;
    static constexpr int Duration = 60 * Rate;
    static constexpr int Capacity = 2048;
    static constexpr Point Exit{0, 26};
    Point Player;
    std::array<Point, 4> Bosses{{{27, 0}, {-27, 0}, {0, 27}, {0, -27}}};
    std::vector<Point> Horde;
    Phase State = Phase::Survive;
    int Health = 100;
    int Ticks = 0;
    int NextHit = 0;
    int Energy = 100;
    int Stamina = 100;
    int Kits = 2;
    int Kills = 0;
    int SpawnSequence = 0;
    int WardUntil = 0;
    int FrozenUntil = 0;
    int NextCast = 0;
    int NextHeal = 0;
    int Selected = 0;
    int LastPower = -1;
    int LastCast = -30;
    int Leader = 0;
    std::array<int, 6> Ready{};
    std::array<int, 4> Vitality{300, 190, 240, 360};
    std::array<Point, 4> Barriers{{{-8,-8},{8,-8},{8,8},{-8,8}}};
    std::array<bool, 4> Broken{};

    bool Flash() const { return Ticks % 313 == 90 || Ticks % 313 == 94; }

    void Activate()
    {
        const Ability& Skill = Arsenal[Selected];
        if (Ticks < NextCast || Ticks < Ready[Selected] || Energy < Skill.Cost) return;
        const Power Effect = static_cast<Power>(Selected);
        Energy -= Skill.Cost;
        NextCast = Ticks + 5;
        Ready[Selected] = Ticks + Skill.Delay;
        LastCast = Ticks;
        LastPower = Selected;
        if (Effect == Power::Ward)
        {
            WardUntil = Ticks + 90;
            return;
        }
        if (Effect == Power::Stasis)
        {
            FrozenUntil = Ticks + 60;
            return;
        }
        int Hits = 0;
        for (int i = 0; i < 4; ++i)
        {
            if (Vitality[i] && Player.Distance(Bosses[i]) <= Skill.Reach)
            {
                Vitality[i] = std::max(0, Vitality[i] - Skill.Damage);
                ++Hits;
                if (Effect == Power::Pulse) return;
            }
        }
        const auto Before = Horde.size();
        Horde.erase(std::remove_if(Horde.begin(), Horde.end(), [&](Point Agent)
        {
            if (Effect == Power::Pulse && Hits) return false;
            if (Agent.Distance(Player) > Skill.Reach) return false;
            ++Hits;
            return true;
        }), Horde.end());
        Kills += static_cast<int>(Before - Horde.size());
        if (Effect == Power::Drain && Hits) Health = std::min(100, Health + std::min(12, Hits*3));
    }

    // One-metre grid. Bound local work even when a rush packs a single cell.
    void SeparateCrowd()
    {
        constexpr int Width = 60;
        std::array<int, Width * Width> Heads;
        Heads.fill(-1);
        std::array<int, Capacity> Links;
        for (int i = 0; i < static_cast<int>(Horde.size()); ++i)
        {
            Point& Agent = Horde[i];
            const int Cell = int(Agent.X+30) + int(Agent.Y+30)*Width;
            Point Push;
            for (int Row = -1; Row <= 1; ++Row)
            {
                for (int Col = -1; Col <= 1; ++Col)
                {
                    int Other = Heads[Cell + Row*Width + Col];
                    for (int k = 0; k < 8 && Other >= 0; ++k, Other = Links[Other])
                    {
                        const double X = Agent.X - Horde[Other].X;
                        const double Y = Agent.Y - Horde[Other].Y;
                        const double Squared = X*X + Y*Y;
                        if (Squared >= .36) continue;
                        if (Squared < 1e-8)
                        {
                            Push.X += (i%2 ? .1 : -.1);
                            Push.Y += (i%3 ? -.06 : .06);
                            continue;
                        }
                        const double Amount = (.6 / std::sqrt(Squared) - 1) * .48;
                        Push.X += X * Amount;
                        Push.Y += Y * Amount;
                    }
                }
            }
            if (Ticks >= FrozenUntil || Agent.Distance(Player) > 10)
            {
                Agent.X = std::clamp(Agent.X + std::clamp(Push.X, -.12, .12), -28.0, 28.0);
                Agent.Y = std::clamp(Agent.Y + std::clamp(Push.Y, -.12, .12), -28.0, 28.0);
            }
            Links[i] = Heads[Cell];
            Heads[Cell] = i;
        }
    }

    bool Finished() const { return State == Phase::Lost || State == Phase::Escaped; }

    void Step(Point Input, Controls Keys = {})
    {
        if (Finished()) return;
        ++Ticks;
        if (Keys.Heal && Kits && Health < 100 && Ticks >= NextHeal)
        {
            --Kits;
            Health = std::min(100, Health + 40);
            NextHeal = Ticks + Rate*3;
        }
        if (Ticks % 4 == 0) Energy = std::min(100, Energy+1);
        if (Keys.Cast) Activate();
        const bool Running = Keys.Sprint && Stamina && (Input.X || Input.Y);
        if (Running) --Stamina;
        else if (!Keys.Sprint && Ticks % 2 == 0) Stamina = std::min(100, Stamina+1);
        const Point Previous = Player;
        const double Speed = (Running ? 9.0 : 6.0) / Rate / std::max(1.0, std::hypot(Input.X, Input.Y));
        Player.X = std::clamp(Player.X + Input.X * Speed, -28.0, 28.0);
        Player.Y = std::clamp(Player.Y + Input.Y * Speed, -28.0, 28.0);

        for (int i = 0; i < 4; ++i)
            if (!Broken[i] && Player.Distance(Barriers[i]) < 1.2) Player = Previous;

        if (Ticks >= Duration) State = Phase::Extract;
        if (State == Phase::Survive && Ticks % 3 == 0)
        {
            for (int Index = 0; Index < 4 && Horde.size() < Capacity; ++Index)
            {
                const double Angle = SpawnSequence++ * 2.399963229728653;
                Horde.push_back({28 * std::cos(Angle), 28 * std::sin(Angle)});
            }
        }

        if (Ticks % 2 == 0) SeparateCrowd();
        int Damage = 0;
        for (Point& Agent : Horde)
        {
            if (Ticks >= FrozenUntil || Agent.Distance(Player) > 10)
                Agent.Approach(Player, 1.65 / Rate);
            if (Agent.Distance(Player) < .75) Damage = 2;
        }
        Leader = Ticks / 60 % 4;
        for (int i = 0; i < 4 && !Vitality[Leader]; ++i) Leader = (Leader+1)%4;
        for (int Index = 0; Index < 4; ++Index)
        {
            if (!Vitality[Index]) continue;
            Point& Boss = Bosses[Index];
            const bool Rush = Leader == Index && Ticks % 60 < 30;
            Point Target = Player;
            if (!Rush && Boss.Distance(Player) > 5)
            {
                // Intercept, flank, and guard the escape route during another boss's rush.
                if (Index == 1) Target.X += 4 * (Player.X - Previous.X) * Rate / 6;
                if (Index == 2) Target.Y += 4;
                if (Index == 3 && State == Phase::Extract) Target = Exit;
            }
            if (Ticks >= FrozenUntil || Boss.Distance(Player) > 10)
                Boss.Approach(Target, (Rush ? 7.0 : 2.2) / Rate);
            for (int i = 0; i < 4; ++i)
                if (Boss.Distance(Barriers[i]) < 1.8) Broken[i] = true;
            if (Boss.Distance(Player) < 2) Damage = 20;
        }
        if (Damage && Ticks >= NextHit && Ticks >= WardUntil)
        {
            Health = std::max(0, Health - Damage);
            NextHit = Ticks + 2 * Rate;
        }
        if (!Health) State = Phase::Lost;
        else if (State == Phase::Extract && Player.Distance(Exit) < 2)
            State = Phase::Escaped;
    }
};
}
