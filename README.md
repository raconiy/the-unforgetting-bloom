# The Unforgetting Bloom

*Persistent Visual Identity in Generative Animation* · Westlake University

[Open the flower studio](https://raconiy.github.io/the-unforgetting-bloom/#studio) · [Watch the film](https://raconiy.github.io/the-unforgetting-bloom/#film) · [Explore the garden](https://raconiy.github.io/the-unforgetting-bloom/) · [中文序 · 如果那天，春天可以重来](https://raconiy.github.io/the-unforgetting-bloom/prologue.html)

[![Remembrance, a short film set in a water garden](stills/remembrance.jpg)](https://raconiy.github.io/the-unforgetting-bloom/#film)

*Time can be reversed. A flower remembers.*

A procedural flower can open, turn away, and return to an earlier stage. When it opens again, the markings inside its petals should still belong to the same flower. **Tissue-anchored memory** stores generated appearance at material points on the moving surface, indexed by each organ’s developmental age. Growth can run backward while the record of what has been seen continues to grow.

## Flower studio

[Pick a flower](https://raconiy.github.io/the-unforgetting-bloom/#studio), change its color, and pluck a leaf or a petal. Turn the flower to inspect the edit, switch to its 3D proxy, or undo the change.

Choose the blush rose from the film, a coral dahlia, a white crocus, or a speckled lily. Each flower keeps its own edits as you move through the garden.

## Explore the work

- [A garden in two layers](https://raconiy.github.io/the-unforgetting-bloom/). Drag the lens over a flower to reveal the underlying 3D proxy. Use the arrows to change arrangements.
- [Revisit](https://raconiy.github.io/the-unforgetting-bloom/#revisit). Follow the flowers as they open out of sight. Compare frames 32 and 160, when the growth stage and viewpoint coincide.
- [Edit the rose](https://raconiy.github.io/the-unforgetting-bloom/original.html#rose) or [orbit the lilies](https://raconiy.github.io/the-unforgetting-bloom/original.html#lily) in the original studies.

The studies pair precomputed renderings with the corresponding proxy at each frame. The garden combines individual plant sequences. Playback speed is independent of diffusion inference time.

## Remembrance

A 72-second short film, 1920 × 804 at 24 fps. A petal rises from the water. A lily opens on the far side of a turn. At the original viewpoint, the flower returns to its earlier stage. As the camera lifts, the garden takes the shape of a rose.

The opening reverses a shot of a petal falling into the water. The garden combines individually rendered plants.

- [00:21 · Lily revisit](https://raconiy.github.io/the-unforgetting-bloom/#film-lily) pairs a shaded 3D proxy with the corresponding generated sequence. The highlighted petal turns away, opens and returns to view. Frames 32 and 160 show the same proxy pose. The rings mark the projected location of one material point on petal 05 in both views.
- [00:41 · Rose edit](https://raconiy.github.io/the-unforgetting-bloom/#film-rose) shows a scripted interaction recorded at capture speed. A material control recolors the bloom. WebGL selects and detaches petal 96. A lightweight preview network renders the edited rose as the camera moves. The angle readout follows the recorded camera poses.

The original score for piano, flute, harp and strings uses [Versilian Studios Chamber Orchestra, Community Edition](https://github.com/sgossner/VSCO-2-CE) instruments ([CC0](https://github.com/sgossner/VSCO-2-CE/blob/master/LICENSE)). The closing quotation is from T. S. Eliot’s [*Burnt Norton*, II](https://tseliot.com/the-eliot-hale-letters/letters/l411). The [Chinese prologue](PROLOGUE.zh-CN.md) draws on chapter IX of Antoine de Saint-Exupéry’s *The Little Prince*.

## Original edition

[The original garden](https://raconiy.github.io/the-unforgetting-bloom/original.html) preserves the [50-second film](https://raconiy.github.io/the-unforgetting-bloom/original.html#film), its score *A Petal on the Air*, and both endings. [Read the original production notes](ORIGINAL.md).

This repository contains the project site, films, and interactive studies. To run locally, serve the repository root with a static HTTP server that supports byte ranges. Font licenses are in [fonts](fonts/).
