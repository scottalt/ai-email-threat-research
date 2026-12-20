# Studio material sources

Local copies of Poly Haven CC0 assets. No remote requests occur during play.

- [Wood Table 001](https://polyhaven.com/a/wood_table_001) for the desk
- [Grey Plaster 02](https://polyhaven.com/a/grey_plaster_02) for the wall
- [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) for the control deck and hardware
- [Brown Leather](https://polyhaven.com/a/brown_leather) for the manuals
- [Studio Small 08](https://polyhaven.com/a/studio_small_08) for reflected fill light

[Asset license](https://polyhaven.com/license)

## Window

[Manhattan Skyline](https://commons.wikimedia.org/wiki/File:Manhattan_Skyline_(199122307).jpeg) by Lars Hamann, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Original JPEG stored locally as manhattan.jpg. The window shader handles framing, cool tint and rain refraction.

## Walkable office

Local diffuse, OpenGL normal and roughness maps under the same CC0 license.

- [Dirty Carpet](https://polyhaven.com/a/dirty_carpet)
- [Blue Metal Plate](https://polyhaven.com/a/blue_metal_plate)
- [Fabric Leather 02](https://polyhaven.com/a/fabric_leather_02)
- [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall)

Desktop uses local 2K WebP conversions for these four scans, Wood Table 001 and Metal Plate 02. Carpet albedo is toned slate to suit the office. Compact displays use 1K JPEGs.

## Archive and lighting

- [Vintage Radio Transceiver](https://polyhaven.com/a/vintage_radio_transceiver) by Mateusz Sadek and [Office Notepads](https://polyhaven.com/a/office_notepads) by Ulan Cabanilla, Poly Haven CC0. The 1K glTF models are repacked as GLB with embedded JPEGs, including ambient occlusion from the red channel. Stationery maps are reduced to 512 pixels.
- [Wood Table Worn](https://polyhaven.com/a/wood_table_worn), photographed by Dimitrios Savva and processed by Rico Cilliers, Poly Haven CC0. Local walnut WebPs are 1K conversions.
- [Plaster 007](https://ambientcg.com/view?id=Plaster007) by ambientCG, [CC0](https://docs.ambientcg.com/license/). Height field photogrammetry, 1K color, OpenGL normal and roughness maps converted to WebP.
- The bounce PNGs are original linear irradiance maps. Regenerate from the repository root with `python scripts/bake-office.py` and NumPy and Pillow installed. They approximate the static shell, desk and permanent light sources. The moving lamp and small props are excluded.
