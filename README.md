# Twin Towers · 3D replay

[Open the replay](https://mysticalg.github.io/twin-towers-3d-replay/) · [Field guide](https://mysticalg.github.io/twin-towers-3d-replay/docs/guide.html) · [Floor and core studies](https://mysticalg.github.io/twin-towers-3d-replay/docs/interiors.html) · [Floor film](https://mysticalg.github.io/twin-towers-3d-replay/docs/Floor-motion.mp4)

An interactive study of the World Trade Center in Lower Manhattan on September 11, 2001. The replay opens paused at 08:41:30 EDT, five minutes before the first impact. The model, comparison clips and diagrams depict the attacks and building collapses.

[![Opening view of the 3D replay](docs/replay.jpg)](https://mysticalg.github.io/twin-towers-3d-replay/)

## Using the study

Press **Space** to start or pause. Choose a chapter to jump through the day. Drag the scene to orbit, scroll to zoom, and use Shift-drag to move the centre. Click a label for the measurements and limits behind it. **Footage** opens a comparison clip. **Methods** links to the guide and source tables. The link button copies the current view.

| Starting point | What to inspect |
| --- | --- |
| [North opening](https://mysticalg.github.io/twin-towers-3d-replay/#t=35913&view=nOpening&rate=1) | Visible slab edges through the north wall |
| [South section](https://mysticalg.github.io/twin-towers-3d-replay/#t=35579&view=sSection&layers=altSouth~1,deckAt~13.43&rate=60) | Floors 79–83, their level references, and the cut depth |
| [Riesman comparison](https://mysticalg.github.io/twin-towers-3d-replay/#t=35941.4024&clip=U003&view=match&rate=0.25&loop=35939.45,35945.8) | Northeast corner at the start of the South Tower collapse |
| [Pollard comparison](https://mysticalg.github.io/twin-towers-3d-replay/#t=35946.2072&clip=U001&view=match&rate=0.25&loop=35942.2,35947.8) | Cloud edges in the street view |
| [North study](https://mysticalg.github.io/twin-towers-3d-replay/north/) | Earlier detailed study of the collapse and exposed remnants |

## Reading the evidence

A point in an image, a published observation, a numerical scenario and an animated estimate are different kinds of evidence. A bright pixel alone cannot identify a source of light. A plume outline cannot establish its contents or cause. Descent in an image cannot identify an object or its landing location. Camera transfers may contain repeated or blended frames.

The [recording table](data/source-map.csv) lists credits, frame numbers, offsets, timing uncertainty and the SHA-256 hashes of the distributed comparison clips. All comparison excerpts are silent. The web encodes preserve frame order and dimensions. Pixel measurements were made before distribution encoding. Read the [image points](data/observations.csv) alongside [camera fits](data/camera-poses.csv) and [reported observations](data/published-observations.csv).

The [interior guide](https://mysticalg.github.io/twin-towers-3d-replay/docs/interiors.html) links to the underlying report pages. Animated floor displacement interpolates between simulation stages. Contact after onset, flames and obscured surfaces are visual estimates. The reconstruction cannot establish the order of hidden structural failures.

## Running locally

Serve this directory with a static HTTP server. For example, run `python -m http.server 8000 --bind 127.0.0.1` and open [the local replay](http://127.0.0.1:8000/). Use a browser with WebGL 2 and H.264 support. No build step or API key is needed. GitHub Pages serves the root of the main branch.

## Credits

This project builds on the [North Tower geometry study](https://github.com/mysticalg/north-tower-geometry). The [field guide](https://mysticalg.github.io/twin-towers-3d-replay/docs/guide.html) credits the photographers, camera operators, source collections and reports used throughout. The separate floor film features “Rooms Without Doors” by Secondary Device. The main 3D replay has no soundtrack. Rights in the recordings, images and music remain with their respective holders.

The viewer uses [Three.js](lib/THREE-LICENSE.txt) and the raw DEFLATE decoder from [fflate](lib/inflate.js).
