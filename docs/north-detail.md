# North Tower in Replay

The time links pause the same interactive scene. Drag to change the view, step through the moment or set a loop.

| Elapsed time | View | What to follow |
| --- | --- | --- |
| [+4.85 s](../index.html#view=custom&camera=-11,32,317,-42,15,48,12&t=37706.854&rate=0.125&layers=clouds~0,trails~0&loop=37705.7,37707.5) | North face | Two jets, with the main dust cloud hidden |
| [+5.45 s](../index.html#view=custom&camera=7.5,1.7,321,-12,1.017,229,2.73&t=37707.45&rate=0.25&loop=37705.56,37710.8) | Aerial | The lower edge of the cloud |
| [+8.84 s](../index.html#view=custom&camera=0,-2,245,-26,8.5,310,9.5&t=37710.84&rate=0.25&loop=37709,37713) | Northwest | The branching curtains and the front of the wall |
| [+12.93 s](../index.html#view=custom&camera=19,9,214,-11.6,2.3,118,1.43&t=37714.93&rate=0.125&layers=tip~1&loop=37713.1,37715.65) | Fork close-up | The tips and the space between them, with **Fork tip test** enabled |
| [+13.14 s](../index.html#view=custom&camera=0,-1,155,-55,7,312,11&t=37715.14&rate=0.25&layers=thinBank~1&loop=37714.1,37722) | Core | Remaining steel with reduced dust |

## What the shapes mean

The standalone [North Tower study](../north/index.html) and Replay share the moving 3D dust field, the jet paths, the steel trajectories and the light transport code. The city, ground front and cameras belong to Replay. Video may be opened in the comparison viewer. It contributes no pixels to these 3D views.

A visible trail, its leading edge and a solid object are three different things. A trajectory fitted to a silhouette only constrains part of the motion. Its extension behind dust, its depth from a single view and the geometry of individual steel pieces are estimates. **Fork tip test** adds a possible solid at one leading edge. Switch it off to inspect the cloud without that object. **Thin the dust** changes visibility. **Puffs and jets** and **Dust trails** switch those contributions separately.

Model opacity is a visual parameter. It does not measure airborne mass, density, temperature, composition, pressure or energy. The observations alone cannot distinguish the cause of a jet or a brightening. The ten-second comparison marks elapsed time from each selected onset. It does not set an end time for either collapse.

For an example of how a different starting point changes the inferred speed of the same panel, try the [Winter Garden flight calculation](steel-routes.html#paths).

## Reproducing the check

Regenerate the local data bundle with `python tools/pack_north_detail.py` after changing the study tables. Run `node tools/test_north_replay.cjs` and `node tools/test_steel_routes.cjs` from the project folder. They check that both views load the same numerical tables, test the branches and jets through time and compare five trial flights against Replay. These are consistency checks on the reconstruction.
