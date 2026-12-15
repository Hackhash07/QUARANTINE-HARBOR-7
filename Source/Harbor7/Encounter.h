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

    bool Finished() const { return State == Phase::Lost || State == Phase::Escaped; }

    void Step(Point Input)
    {
        if (Finished()) return;
        ++Ticks;
        const double Speed = 6.0 / Rate / std::max(1.0, std::hypot(Input.X, Input.Y));
        Player.X = std::clamp(Player.X + Input.X * Speed, -28.0, 28.0);
        Player.Y = std::clamp(Player.Y + Input.Y * Speed, -28.0, 28.0);

        if (Ticks >= Duration) State = Phase::Extract;
        if (State == Phase::Survive && Ticks % 3 == 0)
        {
            for (int Index = 0; Index < 4 && Horde.size() < Capacity; ++Index)
            {
                const double Angle = Horde.size() * 2.399963229728653;
                Horde.push_back({28 * std::cos(Angle), 28 * std::sin(Angle)});
            }
        }

        int Damage = 0;
        for (Point& Agent : Horde)
        {
            Agent.Approach(Player, 1.65 / Rate);
            if (Agent.Distance(Player) < .75) Damage = 2;
        }
        for (int Index = 0; Index < 4; ++Index)
        {
            Point& Boss = Bosses[Index];
            const bool Rush = (Ticks + Index * 60) % 240 < 30;
            Boss.Approach(Player, (Rush ? 7.0 : 2.2) / Rate);
            if (Boss.Distance(Player) < 2) Damage = 20;
        }
        if (Damage && Ticks >= NextHit)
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
