## OFFICIAL HARBOR-7 GAME DESIGN ROSTER

Use the following original, approved game design specifications. Replace provisional names with these names while preserving useful existing implementations.

### 1. Twelve weapons — all unlocked from the beginning

| Weapon              | Type                          | Gameplay role                      |
| ------------------- | ----------------------------- | ---------------------------------- |
| AR-7 Revenant       | Assault rifle                 | Versatile combat                   |
| M-90 Butcher        | Heavy shotgun                 | Close-range combat                 |
| Dagger .50          | Heavy sidearm                 | Emergency backup                   |
| HMG-350 Devastator  | Heavy machine gun             | Horde suppression                  |
| RPG-9 Leviathan     | Fictional heavy launcher      | Anti-boss combat                   |
| MX-20 Thunderstorm  | Grenade launcher              | Area damage                        |
| Vanguard Bow        | Futuristic bow                | Precision combat                   |
| V-8 Chainsaw        | Heavy melee weapon            | Emergency close combat             |
| HELIOS-X            | Directed-energy weapon        | Sustained energy damage            |
| Mjolnir Rail Cannon | Sci-fi electromagnetic weapon | Heavy boss damage                  |
| CERBERUS Minigun    | Rotary weapon                 | Massive crowd control              |
| Blackstar           | Experimental ultimate weapon  | Extreme damage with limited energy |

Every weapon must have a distinctive 3D model, animation, sound, visual effects and gameplay characteristics.

All twelve weapons must be available from the beginning. No grinding or unlocking.

### 2. Five interconnected districts

**District A — Flooded Boulevard**

Flooded city streets, damaged skyscrapers, abandoned vehicles, destroyed containment checkpoints and massive zombie hordes.

**District B — Seaview Grand Hotel**

Photorealistic luxury hotel with a grand lobby, dark corridors, accessible floors, staircases and rooftop combat.

**District C — Abandoned Metro**

Underground railway station with abandoned trains, flooded platforms, dark tunnels and ambush enemies.

**District D — Collapsed Bridge**

Damaged bridge with abandoned vehicles, unstable structures, broken sections and dangerous traversal routes.

**District E — Industrial Harbor**

Massive shipping port with industrial cranes, warehouses, shipping containers, docked ships and dynamic ocean water. The central battlefield for the largest bosses.

All five districts must exist within one seamless level, initially targeting approximately 800 × 800 metres.

### 3. Original four major bosses

| Boss                 | Height     | Primary identity                              |
| -------------------- | ---------- | --------------------------------------------- |
| The Drowned Colossus | 28 metres  | Gigantic marine mutation                      |
| The Stalker          | 3.5 metres | Extremely fast predatory creature             |
| The Siege Titan      | 9 metres   | Heavily armoured destructive giant            |
| The Plague Mother    | 12 metres  | Biological mutation controlling zombie hordes |

All four bosses must become active within the opening 30 seconds and remain simultaneously active until defeated.

Reuse or redesign the existing Brineback, Lantern, Undertow and Breakwater models where suitable, but bring their appearance and behaviour into alignment with the approved boss designs.

### 4. Main character

Name: Elias Ward

Age: 34

Former special operations operative wearing realistic black tactical armour, wet clothing, heavy boots and detailed equipment.

Primary gameplay perspective: cinematic third-person over-the-shoulder shooter.

### 5. Victory conditions

- Defeat all four major bosses.
- Survive the continuous zombie infestation.
- Complete the final extraction sequence.
- Everything happens within one level and one round.

Default difficulty: LAST STAND — NIGHTMARE.

### 6. Permanent specification

Save this entire specification in GAME_DESIGN.md at the GitHub repository root.

Future development agents must treat it as the authoritative game design alongside the approved concept image.

Continue development without restarting. Preserve useful existing code and assets, test all new functionality, and continuously push progress to GitHub.

---

### Companion requirements from the approved brief

The eleven infected classes are Shambler, Runner, Crawler, Stalker, Spitter, Exploder, Brute, Armoured Infected, Swarm Infected, Aquatic Infected and Berserker. Distinguish the Stalker infected from the major boss The Stalker. The six abilities are supplementary equipment.

The reference montage supplied on 15 December 2026 establishes the target for the wet blue-hour shoulder camera, immense marine silhouettes, orange practical lighting, dense crowds and weathered architecture. It is concept art, not a gameplay capture.

![Approved quality reference](docs/approved-concept.png)
