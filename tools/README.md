# Source models

The stage uses geometry exported from `ka.skp` and `floor.skp`.
At the user's request, the planar Sang figure is replaced by the volumetric
stylized person in `assets/person.js`: a relaxed white button-up shirt with rolled
sleeves, charcoal tailored trousers and white lace-up sneakers. Its height remains
the 1.758772 m measured from `Sang.skp`; its appearance is newly modeled.
The exporter retains Sang's original geometry and dimensions as reference data.
The generated `assets/models.js` works with both a static server and local HTML,
without loading or uploading SKP files at runtime. Deploy the `assets` folder
alongside `index.html` and `logo.png`.

To regenerate after changing the source models:

```powershell
python -m pip install skppy==0.10.0
python tools/export_models.py
```

The exporter preserves component transforms, polygon holes, material colors,
embedded texture data and face UV mappings. It converts inches/Z-up to metres/Y-up.
Normals on the aluminium tubes are smoothed; metallic lighting is a viewer setting,
so rendering is not pixel-identical to SketchUp's outlined preview style.

Current source geometry:

| Source | Faces | Exported triangles | Dimensions |
| --- | ---: | ---: | --- |
| ka | 7,832 | 20,848 | 1.20 m between leg axes; 0.668216 m high |
| floor | 17 | 40 | 1.20 × 1.20 m; 0.04 m thick |
| Sang | 19 | 487 | 1.758772 m high; planar figure |

No faces produced empty triangulations. Source models are not modified.

Height means ground to the top of the deck. The foot and adjustment nut below
0.048091 m remain fixed. Only the interval 0.048091–0.148091 m stretches;
everything above it translates rigidly. The original combined deck height is
0.708216 m. The rigid geometry imposes a minimum above 0.608216 m, rounded up
to 61 cm for integer input. The UI maximum remains 120 cm; this is a visual
configuration range, not a manufacturer's structural rating.

The module size now follows the actual 1.20 m source instead of the old 1.22 m
approximation. Changing source dimensions or the leg assembly requires reviewing
the extension interval and height bounds in `assets/model-viewer.js` and `index.html`.
