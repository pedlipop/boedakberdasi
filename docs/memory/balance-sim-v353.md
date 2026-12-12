---
name: Balance simulation of v3.5.3 (Dec 2026)
description: Results/assumptions of the 3000-game bot simulation; read before balance work
---
- Simulator: /mnt/project-files/simulation/bb_sim.py (python3 bb_sim.py <P> <N> mix|coop|bal|self; BBFLAGS=no_q34,tutup2,sogok25,pair4 for what-ifs). Report doc: https://claude.ai/artifact/HNifCjEdxWAC77ezvTFN52
- Card-sheet check: Kinerja #11 per theme = 0/0 +2 Bonus + attach theme Memo (verified on image).
- Current rules (mixed bots): team loss 75% 4P / 46% 5P / 61% 6P, mostly Q4 Bangkrut. Menang Penuh 4.5/12.8/6.2% of players. 4P worst (Rapat Buntu 26% of rounds). Seat/theme fair.
- Situasi runs out in 97% of 6P games (~round 21/24), 38% at 5P. Memos pass ~95% (act as gifts). Bonus floods (10-18 unused at end).
- What-ifs: Tutup Q3-4 -2 -> 65/33/47%; no Q3-4 Krisis extra -> 51/23/36%; 4P single pair safe -> 64%.
- Recommended to user (pending decision): Tutup Q3-4 -2 + 4P pair rule. Untested proposals: Situasi reshuffle, Memo reward removal, Bonus cap / Sogok 1x, remove AKS-021/030, fix SIT-020.
- 18 assumptions A1-A18 listed in the doc; none confirmed by user yet.
