# Reassembling the core steel

[Refit the welded pair](https://mysticalg.github.io/twin-towers-3d-replay/core.html?w=2&sample=C-88a) · [Trace the upper section backwards](https://mysticalg.github.io/twin-towers-3d-replay/core.html?w=1&mode=breakup&track=upper) · [Late South Tower view](https://mysticalg.github.io/twin-towers-3d-replay/core.html?w=2&mode=breakup&dt=23.22) · [Look behind S04](https://mysticalg.github.io/twin-towers-3d-replay/core.html?w=2&mode=puffs&puff=S04)

## From a recovered piece to its place in the tower

Start with **Refit steel**. Gold shows the surviving length. Rotate it, play the fit and zoom out to see its position in the tower. The [register](../data/core-reassembly.csv) lists 12 assignments on nine distinct column lines. Two of the 12 are the two sides of one welded specimen. The plan has all 47 lines in each tower.

| Tower | Line | Piece | What survives |
|---|---:|---|---|
| North | 504 | B-6152-2 | Bottom 2 ft of the member between floors 33 and 36 |
| North | 508 | B-1011 | Bottom 2–3 ft between floors 51 and 54. The drawing uses 2½ ft |
| North | 603 | C-80 | Lower 13 ft of the 92–95 member. The lower bolts failed and steel tore at the other end |
| North | 605 | HH | Lower 16 ft of the 98–101 member, folded back near floor 99 |
| North | 803 | B-6152-1 | Bottom 3 ft between floors 15 and 18 |
| North | 904 | C-71, C-155, C-65 | Three separate lengths starting near floors 77, 83 and 86. The photographs show different degrees of bending |
| South | 701 | C-90 | Full length between floors 12 and 15 |
| South | 801 | C-88b and C-88a | Upper 8 ft of the 77–80 member welded to the lower 16 ft of the 80–83 member |
| South | 1008 | C-30 | The 24 ft member between floors 104 and 106. Its length helped resolve a partial marking |

[NIST's inventory, figures 3–12 and 3–13](https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=909045#page=67) gives the assignments and photographs. [Chapter 4 of the steel damage report](https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1-3cv1.pdf#page=87) describes the ends and the [intact weld](https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1-3cv1.pdf#page=91). Cuts made during recovery can alter what is left. A short sample alone cannot identify where or when the original member separated.

The model takes each centre line from the [plan register](../data/core-register.csv) and uses the scheduled section sizes. A typical splice sits [about three feet above a floor](https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1-2a.pdf#page=35). Actual splice elevations vary. The fit preserves length as it rotates segments at approximate bends. The starting point beside the column is a viewing position. The order of the bends, their radius, the elevation of each splice and the resting location on the pile cannot all be recovered from the photographs.

## Reading the movement

The replay follows the roof tilt first. Groups of connected lengths rotate together. Adjacent seats separate, then parts can turn independently. The South Tower has a set of narrower uprights that remain visible late. In the North Tower the late steel follows the existing articulated remnant, with the side prong moving separately. A vertical reference cage can remain on screen when the steel has moved.

NIST gives approximate heights of 60 stories in the North Tower and 40 in the South Tower for substantial surviving portions. The isolated tips in the drawings can extend above those heights. The maximum of a fitted silhouette is a choice of scale and depth, especially in the South Tower. It does not indicate a continuous core of that height.

The animation is a kinematic interpretation. The roof motion, visible edges and recovered lengths constrain different things. The programme selects intermediate joint times, connections between neighbouring members, turn rates, hidden paths and the handover to the site debris. Only the nearest visible portion of an object may be measured. The origin assigned to a moving outline is a candidate. There is no evidence linking any of those five outlines to a particular recovered specimen. The on-screen clocks use each tower's own replay zero.

The [footage log](../data/core-footage.csv) includes the recovery views reviewed in *America Rebuilds II*, two ABC views of the North remnant and the Wall Street recording. The pile shows long members as well as panels with repeating window openings. None of the marks in those selected recovery frames supports an additional numbered assignment. The exterior fork and the two later uprights in [G26D148](south-span.md) are separate sightings.

### North Tower

In **Collapse**, choose one of the five moving features and use **Trace back**. The supported parts of the [tracks](../north/data/falling-sections.csv) and [remnant contours](../north/data/remnants.json) span 349 sampled positions. The rest of the movement interpolates between observations or extends back to a [possible starting position](../north/data/estimated-origins.csv). You can scrub forward from the same position.

At +22.133 s the upper and lower sloping ends appear separately in frame 687 of Onno de Jong's recording. The Tim Main and Mike Ballou and E.C. Norbro views offer different sightlines. Dust and viewing angle limit what can be distinguished. The [117 projected image positions](../data/core-frame-check.csv) give predicted pixels at 13 times in three movies, measured from the top left at each file's resolution. A *fit view* contributed to that point. A *comparison* is another projection, which may be hidden. These are projections of existing fitted curves. Counting them as new observations would double-count evidence.

### South Tower

[Open the recorded frames](wall-street.html). In G26D148, the early fork turns through the image near 19:16.489. After a camera pan, two upright patches A and B appear near 19:31.570. C lies on the image of the North Tower. It provides a reference for common camera motion. The animated supports behind A and B represent possible sightlines. Their column numbers are unknown.

The [image check](../data/core-south-check.csv) uses the same [image marks](../data/south-uprights.csv) that informed the fit. It projects the updated steel into the original 1440 × 1080 frame and compares it to each mark. The relative error subtracts the image offset of C before taking the distance. This reduces common drift, though parallax and motion of C can affect it.

| Mark | Source frames | Samples | Median error | Median relative to C |
|---|---|---:|---:|---:|
| A | 35106–35160 | 55 | 5.16 px | 1.28 px |
| B | 35106–35145 | 40 | 4.36 px | 1.38 px |

The labels stop at the last supported frame. One view cannot establish the true depth, a precise break time or an absolute error in metres.

## Floor beams, braces and the outward arm

Use **Floor beams** for horizontal framing and **Diagonal braces** for the lobby, plant levels and hat truss. Both start before movement and follow the same columns through the remnant stage. The previous view used sparse framing and then replaced it with a different mesh partway through the replay.

The [NIST framing description](https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1-2a.pdf#page=35) and [hat truss model](https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1-2a.pdf#page=74) guide the layout. Connections between neighbouring lines represent the floor grid. The lobby and mechanical braces are examples of how the bays were braced. The roof uses the project’s digitised truss members, rotated with the core for WTC 2. None of these links establishes the precise connection failure sequence.

A connected beam retains its length as its seats turn. If the columns move beyond its reach, the model releases a seat or divides the beam into shorter lengths whose total equals the original. The post groups turn together below the fitted North Tower tips. Use **Follow piece** to see a sample on a possible path. A piece’s assigned location and length come from the stock record. Its flight, individual bends and final location cannot be recovered from that record.

[Three camera checks](../data/core-arm-check.csv) give predicted image positions for five instants per recording. These pixels locate the model in the source images. They are projections, not independent measurements. At +12.40 s dust obscures the proposed junction. The first fitted upper outline of the outward arm is at +13.17 s. By +14 s the outward motion can be seen. There is no individual member identification, measured joint bend or local temperature for the circled section.

## Comparing a dust outlet with the core

Choose **Dust puffs**. Turn the camera from the elevation to an oblique view and read the plan. The eight principal [North Tower traces](../north/data/jet-interiors.csv) and [South Tower S04](../data/four-puff-views.csv) use exterior positions. The coloured axis represents a selected line in the initial aircraft damage scenario. It can be changed on the plan. For S04 the side offset of line 903 is under 0.1 m in the straight-on projection, while the two positions are about 39 m apart in depth. That line is distinct from the recovered weld on 801.

At +8.43, +8.87 and +9.27 s the CBS West Side Highway, NY1 West Street and BBC Motion Gallery views still show the lower façade behind dust at these heights. The wall now follows the middle height curve used in the detailed North study. The lower dust edge continues independently. Once the lower wall is obscured, its disappearance is interpolated. Each principal outlet starts at its registered wall position, even if the first resolved cloud centre is several metres away.

The impact scenarios describe an earlier condition. Outlet positions do not determine the simulated break times. Alignment in one image cannot identify an internal route or a cause. [NIST's tower investigation, questions 31 and 32](https://www.nist.gov/world-trade-center-investigation/study-faqs/wtc-towers-investigation) discusses the late core remnants and the release of air and debris.

## Reproducing the checks

From the project root, run the following commands with Python 3.10 or later and Node.js 18 or later.

```sh
python tools/build_core_members.py
node tools/test_core_sections.cjs
```

The tests check the two plans, impact cases A–D, sample lengths during refitting, the weld, finite poses, deterministic seeking, supported North points and the South projection table. Run `node tools/test_core_sections.cjs --export` to refresh that table after changing the geometry. Review any changes against the frames before publishing. No movie files or external dependencies are needed for these numerical checks.
