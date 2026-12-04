# Retrieval benchmark

Four synthetic campus operations documents. All methods return five chunks. Every labeled passage must appear in the top five for complete evidence. Low confidence is a UI hint. The no-answer row measures how often that hint appears.

| Metric | Vector only | Hybrid | Hybrid + rerank |
| --- | ---: | ---: | ---: |
| Complete evidence at 5 | 35/40 | 40/40 | 40/40 |
| First passage at rank 1 | 37/40 | 28/40 | 40/40 |
| Paraphrase complete at 5 | 20/20 | 20/20 | 20/20 |
| Exact ID complete at 5 | 8/8 | 8/8 | 8/8 |
| Multi-chunk complete at 5 | 7/12 | 12/12 | 12/12 |
| No-answer flagged low | 0/8 | 0/8 | 3/8 |
| Answerable flagged low | 0/40 | 0/40 | 1/40 |

## Per-question results

Cells show one rank per expected passage, or the confidence for no-answer cases.

| Case | Type | Question | Vector only | Hybrid | Hybrid + rerank |
| --- | --- | --- | --- | --- | --- |
| q01 | paraphrase | What stores motion to keep the lights on when the grid dies at Alder? | 1 | 1 | 1 |
| q02 | paraphrase | At Alder, where should someone on foot descend after the protective barrier comes down? | 1 | 1 | 1 |
| q03 | paraphrase | What material quiets the humming equipment at Alder? | 1 | 4 | 1 |
| q04 | paraphrase | Which person can let someone in without the usual clearance at Alder? | 1 | 2 | 1 |
| q05 | paraphrase | What color shows the backup apparatus is standing by at Alder? | 1 | 2 | 1 |
| q06 | exact_id | What item should a technician bring back for VX-417? | 1 | 1 | 1 |
| q07 | exact_id | Which stock number identifies the purple locking clip at Alder? | 1 | 1 | 1 |
| q08 | multi_chunk | How long can Alder keep ordinary loads running without the grid, and how far ahead must a planned outage be announced? | 2, 1 | 1, 2 | 2, 1 |
| q09 | multi_chunk | For Alder, what is the thermal trip point and how much space should the inspector measure under the rail? | 1, 2 | 1, 5 | 2, 1 |
| q10 | multi_chunk | When is the Alder annual drill and who can sign an exception allowing entry? | miss, 1 | 1, 3 | 2, 1 |
| q11 | no_answer | What tensile load will Alder's barrier withstand? | high | high | medium |
| q12 | no_answer | How long does an Alder temporary access waiver remain valid after it is signed? | high | high | high |
| q13 | paraphrase | What holds potential energy in pressurized gas at Birch when electricity fails? | 1 | 1 | 1 |
| q14 | paraphrase | What's the walkable alternate way down after Birch secures the usual route? | 1 | 1 | 1 |
| q15 | paraphrase | What material muffles the machinery at Birch? | 1 | 3 | 1 |
| q16 | paraphrase | At Birch, whose sign-off can waive the normal access prohibition? | 1 | 1 | 1 |
| q17 | paraphrase | What hue means the spare machine is ready at Birch? | 1 | 1 | 1 |
| q18 | exact_id | What item should a technician bring back for VX-471? | 2 | 2 | 1 |
| q19 | exact_id | Which stock number identifies the amber locking clip at Birch? | 1 | 1 | 1 |
| q20 | multi_chunk | How long can Birch keep ordinary loads running without the grid, and how far ahead must a planned outage be announced? | 4, 1 | 2, 1 | 2, 1 |
| q21 | multi_chunk | For Birch, what is the thermal trip point and how much space should the inspector measure under the rail? | 1, 2 | 1, 5 | 2, 1 |
| q22 | multi_chunk | When is the Birch annual drill and who can sign an exception allowing entry? | miss, 1 | 1, 3 | 2, 1 |
| q23 | no_answer | At what depth is Birch's compressed-air bank buried? | medium | medium | medium |
| q24 | no_answer | What noise reduction in decibels does Birch require of its muffling material? | high | high | low |
| q25 | paraphrase | Which chemistry lets Cedar keep operating during a blackout? | 3 | 1 | 1 |
| q26 | paraphrase | Where can a pedestrian cross after Cedar seals the regular approach? | 1 | 1 | 1 |
| q27 | paraphrase | What fibrous padding absorbs sound around Cedar's equipment? | 1 | 1 | 1 |
| q28 | paraphrase | Who can make an exception to Cedar's restriction on entry? | 1 | 2 | 1 |
| q29 | paraphrase | Which light means the spare system is waiting to be used at Cedar? | 1 | 1 | 1 |
| q30 | exact_id | What item should a technician bring back for VX-714? | 3 | 4 | 1 |
| q31 | exact_id | Which stock number identifies the silver locking clip at Cedar? | 1 | 1 | 1 |
| q32 | multi_chunk | How long can Cedar keep ordinary loads running without the grid, and how far ahead must a planned outage be announced? | 3, 1 | 1, 2 | 2, 1 |
| q33 | multi_chunk | For Cedar, what is the thermal trip point and how much space should the inspector measure under the rail? | 1, 3 | 1, 5 | 1, 2 |
| q34 | multi_chunk | When is the Cedar annual drill and who can sign an exception allowing entry? | miss, 1 | 1, 3 | 2, 1 |
| q35 | no_answer | What voltage does Cedar's cell rack deliver to the switchgear? | medium | medium | low |
| q36 | no_answer | What was the date of Cedar's last completed scheduled review? | high | high | high |
| q37 | paraphrase | What stores energy in pressurized liquid for Dogwood during a blackout? | 1 | 1 | 1 |
| q38 | paraphrase | Which way can walkers get through once Dogwood bars the normal approach? | 1 | 1 | 1 |
| q39 | paraphrase | What repurposed fabric keeps Dogwood's machinery quieter? | 1 | 2 | 1 |
| q40 | paraphrase | Who at Dogwood can set aside the normal entry restriction? | 1 | 1 | 1 |
| q41 | paraphrase | Which visible indication shows reserve equipment waiting to take over at Dogwood? | 1 | 3 | 1 |
| q42 | exact_id | What item should a technician bring back for VX-741? | 1 | 2 | 1 |
| q43 | exact_id | Which stock number identifies the black locking clip at Dogwood? | 1 | 1 | 1 |
| q44 | multi_chunk | How long can Dogwood keep ordinary loads running without the grid, and how far ahead must a planned outage be announced? | miss, 1 | 3, 2 | 2, 1 |
| q45 | multi_chunk | For Dogwood, what is the thermal trip point and how much space should the inspector measure under the rail? | 1, 4 | 3, 5 | 1, 2 |
| q46 | multi_chunk | When is the Dogwood annual drill and who can sign an exception allowing entry? | miss, 1 | 1, 3 | 2, 1 |
| q47 | no_answer | How much hydraulic fluid does Dogwood need for a full refill? | medium | medium | low |
| q48 | no_answer | What radio frequency should a Dogwood worker use to reach Ravi Das? | medium | medium | medium |
