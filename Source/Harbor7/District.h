#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>

namespace Harbor
{
struct District
{
    static constexpr int Width = 805;
    static constexpr int Cells = Width * Width;
    static int Cell(double X, double Y)
    {
        return int(std::round(X))+402 + (int(std::round(Y))+402)*Width;
    }

    static const char* Name(double X, double Y)
    {
        if (Y < -80) return "Collapsed Bridge";
        if (Y < 80) return "Industrial Harbor";
        if (X < -90) return "Seaview Grand Hotel";
        if (X > 90) return "Abandoned Metro";
        return "Flooded Boulevard";
    }

    static bool Open(double X, double Y)
    {
        if (std::abs(X)>400 || std::abs(Y)>400) return false;
        if (Y < -24)
        {
            if (std::abs(X)>12) return false;
            if (Y < -152 && Y > -180 && X < 3) return false;
            if (Y < -266 && Y > -298 && X > -4) return false;
            return true;
        }
        if (Y >= 54)
        {
            if (Y < 99)
                return std::abs(std::remainder(Y-62,15.0)) > 5.7 ||
                    std::abs(std::remainder(X,12.0)) > 5.3 || std::abs(X)>89;
            if (std::abs(X)<90 && std::abs(X)>15)
                return std::abs(std::remainder(Y-120,40.0))>13;
            return true;
        }
        const double Side = std::abs(X);
        if (Y >= 54)
        {
            return Y < 56 || Y > 68 || std::abs(std::remainder(X,12.0)) > 5.3;
        }
        if (Side <= 7)
        {
            if (std::abs(X+5)<1.6 && (std::abs(Y+12)<3.4 || std::abs(Y-6)<3.4 ||
                std::abs(Y-23)<3.4 || std::abs(Y-41)<3.4)) return false;
            if (std::abs(X-5)<1.6 && (std::abs(Y+1)<3.4 || std::abs(Y-14)<3.4 ||
                std::abs(Y-28)<3.4)) return false;
            return true;
        }
        if (Side >= 25)
        {
            if (std::abs(Side-32)>6.3) return true;
            return std::abs(Y-5)>7.3 && std::abs(Y-23)>7.3 && std::abs(Y-42)>7.3;
        }
        return std::abs(Y+6)<=3 || std::abs(Y-34)<=3;
    }

    // One shared breadth-first field for the horde. Rebuild on cell transitions.
    std::vector<int> Next = std::vector<int>(Cells,-1);
    std::vector<int> Walkable;
    std::vector<unsigned char> Land = std::vector<unsigned char>(Cells);
    int Goal = -1;
    District()
    {
        for (int i=0; i<Cells; ++i)
            if (Open(i%Width-402, i/Width-402))
            {
                Land[i] = 1;
                if (std::abs(i%Width-402)<40 && std::abs(i/Width-402)<56)
                    Walkable.push_back(i);
            }
    }

    void Route(int Target)
    {
        if (Goal == Target || !Land[Target]) return;
        Goal = Target;
        std::fill(Next.begin(), Next.end(), -1);
        std::vector<int> Queue{Goal};
        Next[Goal] = Goal;
        for (size_t i=0; i<Queue.size(); ++i)
        {
            const int From = Queue[i];
            for (int To : {From+1, From-1, From-Width, From+Width})
            {
                if (To<0 || To>=Cells || Next[To]>=0 || !Land[To]) continue;
                Next[To] = From;
                Queue.push_back(To);
            }
        }
    }
};
}
