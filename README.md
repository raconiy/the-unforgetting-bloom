# The Unforgetting Bloom

*Persistent Visual Identity in Generative Animation* · Westlake University

[Open the flower studio](https://raconiy.github.io/the-unforgetting-bloom/#studio) · [Watch the film](https://raconiy.github.io/the-unforgetting-bloom/#film) · [Explore the garden](https://raconiy.github.io/the-unforgetting-bloom/) · [中文序 · 如果那天，春天可以重来](https://raconiy.github.io/the-unforgetting-bloom/prologue.html)

[![Remembrance, a short film set in a water garden](stills/remembrance.jpg)](https://raconiy.github.io/the-unforgetting-bloom/#film)

*Time can be reversed. A flower remembers.*

A procedural flower can open, turn away, and return to an earlier stage. When it opens again, the markings inside its petals should still belong to the same flower. **Tissue-anchored memory** stores generated appearance at material points on the moving surface, indexed by each organ’s developmental age. Growth can run backward while the record of what has been seen continues to grow.

## Flower studio

[Pick a flower](https://raconiy.github.io/the-unforgetting-bloom/#studio), change its color, and pluck a leaf or a petal. Turn the flower to inspect the edit, switch to its 3D proxy, or undo the change.

Choose the blush rose from the film, a dahlia, a golden rose, a crocus, or a speckled lily. Each flower keeps its own edits as you move through the garden.

## Explore the work

- [A garden in two layers](https://raconiy.github.io/the-unforgetting-bloom/). Drag the lens over a flower to reveal the underlying 3D proxy. Use the arrows to change arrangements.
- [Revisit](https://raconiy.github.io/the-unforgetting-bloom/#revisit). Follow the flowers as they open out of sight. Compare frames 32 and 160, when the growth stage and viewpoint coincide.
- [Edit the rose](https://raconiy.github.io/the-unforgetting-bloom/original.html#rose) or [orbit the lilies](https://raconiy.github.io/the-unforgetting-bloom/original.html#lily) in the original studies.

The studies pair precomputed renderings with the corresponding proxy at each frame. The garden combines individual plant sequences. Playback speed is independent of diffusion inference time.

## Remembrance

A 72-second short film, 1920 × 804 at 24 fps. A petal rises from the water. A lily closes to a bud and opens again. As the camera lifts, the garden takes the shape of a rose.

The film opens with a reversed shot and uses a composited garden. From 00:41 to 00:53, a scripted pointer drives a recorded editing session at capture speed. Color comes from a browser material control. WebGL displays the moving petal and a separate lightweight network previews the edited rose at a fixed stage of growth.

The original score for piano, flute, harp and strings uses [Versilian Studios Chamber Orchestra, Community Edition](https://github.com/sgossner/VSCO-2-CE) instruments ([CC0](https://github.com/sgossner/VSCO-2-CE/blob/master/LICENSE)). The epigraphs are from Louise Glück’s [*The Wild Iris*](https://www.stereoma-sa.gr/en/p/poetry/the-wild-iris/) and T. S. Eliot’s [*Burnt Norton*, II](https://tseliot.com/the-eliot-hale-letters/letters/l411). The [Chinese prologue](PROLOGUE.zh-CN.md) draws on chapter IX of Antoine de Saint-Exupéry’s *The Little Prince*.

## Original edition

[The original garden](https://raconiy.github.io/the-unforgetting-bloom/original.html) preserves the [50-second film](https://raconiy.github.io/the-unforgetting-bloom/original.html#film), its score *A Petal on the Air*, and both endings. [Read the original production notes](ORIGINAL.md).

This repository contains the project site, films, and interactive studies. To run locally, serve the repository root with a static HTTP server that supports byte ranges. Font licenses are in [fonts](fonts/).
