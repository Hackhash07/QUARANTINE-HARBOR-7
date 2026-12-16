# Gameplay captures and verification

The captures come from Chromium sessions playing the browser build. The generated title screen is excluded. All 44 public files matched the local dist files in commit c9361ff when checked after publication.

| Run | Render resolution at report | Average frames/s | Startup | JS heap at report |
|---|---:|---:|---:|---:|
| Headless Chromium, CPU renderer, 28 simulation seconds | 1088 × 612 | 39.7 | 2.775 s | 119 MiB |
| Shared Chrome, public URL, short CPU test | 674 × 432 | 2.4 | 2.812 s | 100 MiB |
| Headless Chromium, forced SwiftShader WebGL 2, Low | 775 × 436 | 1.2 | 5.486 s | 131 MiB |

The headless tests fulfilled asset requests locally from dist. Only the shared Chrome test includes real hosting latency. Startup measures navigation to game initialization. Chromium heap values are approximate samples, not total memory or peak process usage. Frame rates are wall-time averages from the game HUD. The simulator limits long steps, so very slow machines run in slow motion. The shared Chrome and SwiftShader runs were too slow for comfortable play. No physical GPU or Mac was measured.

## WebGL 2

![Quay in WebGL](harbor.jpg)
![Equipment switch in WebGL](contact.jpg)

## CPU fallback

![Opening approach](software.jpg)
![Weapon switch and movement](action.jpg)
![Brineback arriving behind the containers](brineback.jpg)

The normal-speed run reached Brineback, recorded four kills, ended in defeat and restarted with full health. Run node tests/survival.cjs to repeat the input sequence. Random spawns can change the outcome. The accelerated test in tests/round.cjs restored health and verified four simultaneous bosses followed by the scripted victory state. A natural victory and sustained late-round performance remain unverified.
