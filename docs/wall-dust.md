# The falling wall in 3D

Open [Wall Street in Replay](../index.html#t=35947.30830&view=sWall&rate=0.25&loop=35939.61,35951.57&layers=quality~high) and drag to look along the edge. Use **Fork study → The eight ends** to follow the tips. **Thin dust** exposes the geometry. The selected time, speed, and material paths persist as the camera turns.

The steel, the gap behind its upper edge, the spreading trails and the brighter front in the southeast bank occupy the same scene in every view. Dust is emitted from past positions on the falling section. The renderer samples that medium in site coordinates, stops against opaque geometry, and uses a light field registered at the Wall Street station. No video element or screen-aligned surface carries the cloud. There is a strong constraint from one sightline. The light contribution fades toward oblique views, where the shape and depth come from the volume model. Outside the time interval the model runs without that field. The unfitted medium is also available via **Dust fit** in the synchronized G26D148 comparison.

## What is measured

The [silent transfer](../footage/U004.mp4) comes from NIST Release 27, 42A0272, G26D148. Use the [frame viewer](wall-street.html) to inspect the edge marks separately. A modelled line between glimpses is uncertain. Neither the depth of the wall behind the cloud nor its landing can be measured uniquely from this view. The dark/bright classification describes appearance only.

The build uses 223 frames out of 334 from 34439 through 34772. Every third frame is excluded when estimating the field. The missing instants and intermediate ticks are interpolated in both directions. The field contains a cover estimate, diffuse illumination, a warm/cool mixture and an estimated forward depth. The browser loads nearby pages on demand. At most three compressed pages are active, each with nine samples and one sample overlapping the next page. Leaving the interval releases the textures.

## Checks against the 111 skipped frames

| South collapse time | Pooled sunlit mask overlap | Tracked features within 4 px |
|---|---:|---:|
| +0.80 to +11.81 s | 91.74% | 15,990 of 16,788 (95.25%) |
| +6.00 to +11.81 s | 93.65% | 9,010 of 9,513 (94.71%) |
| +7.77 to +9.55 s | 93.90% | 2,531 of 2,725 (92.88%) |

The mask overlap at +8.31 s is 93.95%. At +10.61 s it is 92.59%. The mean of all 111 individual overlaps is 91.12%. Some early frames fall below 90%. [All frame checks](../data/wall-fit-checks.csv)

For the shape check, compare the intersection and union of warm, bright pixels in the central and lower bank (columns 430–1329 and rows 355–1059, with the foreground masked). Both images use the same thresholds and a five-pixel morphological closing. For motion, start from the same coordinates and independently track image texture through 0.1001 s. Only well-tracked source features moving at least two pixels are scored. Model tracking failures count as misses. Median displacement error is 0.66 pixels on the 1440 × 1080 grid.

These are image-space agreement checks on this transfer, with adjacent frames used for fitting. They depend on the fitted station, transfer, exposure, crop and thresholds. They do not independently validate motion in depth, the full cloud, a particular component identity or a physical cause.

## Reproduction

From the repository root, use Python with NumPy and OpenCV to run `python tools/build_wall_dust.py NEW_DIRECTORY`. Compare the resulting field cache with `data/wall-dust`. Run `node tools/test_wall_dust.cjs` for timing, orbit, visibility and resource tests. To rescore, render 4:3 frames at high quality with the U004 registered camera and full dust, without the interface or labels. Name them U004-34440.jpg through U004-34770.jpg in steps of three. Run `python tools/check_wall_dust.py RENDER_DIRECTORY NEW_DIRECTORY`. The CSV includes counts before rounding.
