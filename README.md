# Live Anatomy Atlas

A free, open-source 3D surgical anatomy web application designed for postgraduate surgical exam revision (UK **MRCS Part A/B**) and medical education.

## Highlights

- **Whole-body 3D viewer (`2,934` structures, `11.89 MB` Draco-compressed GLB):** Progressive two-tier loading (left upper limb loads first at `1.09 MB`, followed by the full body) across **9 layers** (*Bones, Ligaments & joints, Cartilage, Muscles, Arteries, Veins, Nerves, Lymphatics, Organs*) with individual opacity sliders.
- **Bone landmarks and muscle attachments:** Select a bone to see its landmarks as dots and tap one for its name. Muscle attachments cover the whole body on both models, with origins in red and insertions in blue. A quiz asks which numbered pin marks a landmark, and missed questions can be tried again.
- **Female and male models:** Switch between the two in the same view. The female model has her own skeleton, pelvic organs, pelvic floor and breasts, with facts and quiz questions to match (`2,996` parts, a separate 13.4 MB download).
- **12 region views:** Whole body, Upper limb, Hand, Head & neck, Brain & cranial cavity, Thorax, Abdomen & pelvis, Pelvis & perineum, Back & spine, Lower limb, Knee, and Foot. Limbs, hands, knees and feet can be shown on the left, the right or both sides.
- **Cross-section view:** Move an axial, coronal or sagittal cut through the model with a slider or a small body map, and click any cut surface to name it. Switch to the Slice view to see only the cut, flat or 5 mm thick, in standard scan orientation, and scroll through the body. It shows the model's own anatomy, not simulated CT or MRI.
- **Real CT beside the model:** Compare the slice with a real, anonymised CT of a healthy volunteer lying with his arms down, from the top of the head to mid-thigh. Both move together, matched by vertebral level and, for the arms, at their joints, and tapping an outline on the scan selects that structure in the atlas. The scan is a different person from the model, so organs can sit at other levels. The outlines come from a research dataset and can be wrong at the edges. The knee and foot, which that scan does not reach, use the CT of a female body donor beside both bodies, with bones and muscles outlined by AI and software.
- **Bidirectional highlighting & deep-nerve X-ray:** Selecting a muscle illuminates all of its heads and its innervating nerve(s) — rendering deep occluded nerve segments as dashed gold behind muscle tissue. Selecting a nerve illuminates every muscle it supplies.
- **Curated MRCS Facts (`535` structures / `1,448` facts):** Cross-linked surgical anatomy notes across all regions with dual-innervation support, citations, forgiving search by English or Latin name, abbreviation or everyday term, and shareable URLs.
- **6 Interactive Regional Nerve Maps:** Two-way SVG lesion simulators linked directly to the 3D model for the *Brachial plexus*, *Lumbosacral plexus*, *Cranial nerves (CN I–XII) & sympathetic chain*, *Thoracic mediastinal & wall nerves*, *Abdominopelvic & inguinal nerves*, and *Spinal cord tracts & cauda equina*.
- **4-Mode MRCS Quiz (`73` questions):** *Find it* (click directly on the 3D body), *Name it* (spot test with autocomplete), *Link it* (anatomical relationships), and *Clinical vignettes*, filterable by Region, Mode, and Structure Type.
- **3D print export:** Select one or more structures and download them life size as 3MF (separate, named and coloured parts) or STL. Cut ends of vessels and nerves are closed automatically, and the app warns about parts that are very thin or still have gaps.
- **100% client-side, zero API keys:** Static Vite + React + Three.js build requiring no backend or paid APIs.

## Local Development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173/`.

## Production Build

```bash
npm run build
```

Production builds default to `base: '/live-anatomy-atlas/'` in `vite.config.ts` (overrideable via `VITE_BASE_PATH`). Each whole-body layer is split into an outer file, which loads first, and a deep file: `scripts/split_outer.py` does this after every export, using the list made by `scripts/find_outer_parts.py`. All GLB models and Draco decoders resolve dynamically via `import.meta.env.BASE_URL`, and `vercel.json` includes immutable cache headers for `/models/` and `/draco/`.

## Licences & Attribution

- Application code: **GPL-3.0-or-later** (see `LICENSE`) **or CC BY-SA 4.0** (see `LICENSES/CC-BY-SA-4.0.txt`), at your choice.
- 3D models: **Z-Anatomy** (**CC BY-SA 4.0**), **BodyParts3D** (DBCLS; the kidneys **CC BY 4.0**) **OpenEar** (Sieber et al. 2019; the inner ears, ossicles and eardrums **CC BY 4.0**) and **Brain for Blender** (Anderson M. Winkler; the cerebral cortex and white matter **CC BY-SA 3.0**) — see `LICENSES/CREDITS.md`.
- Female model: the male model reshaped, with parts from **BoneHub** (**CC BY 4.0**), the **Human Reference Atlas** (**CC BY 4.0**) and the **Pilsen pelvic model** (**MIT**) — see `LICENSES/CREDITS.md`.
- CT scan and its outlines: **DEPICT-RH Multimodal-HC**, participant sub-044, Hinge et al., Scientific Data 2026 (**CC BY 4.0**).
- CT of the knee and foot: the **Visible Human Female**, courtesy of the U.S. National Library of Medicine, under its [terms](https://www.nlm.nih.gov/databases/download/terms_and_conditions.html). The outlines are our own, drawn by AI and software.
- MRI of the brain and its outlines: the **human phantom dataset**, [Lüsebrink et al.](https://doi.org/10.24352/UB.OVGU-2020-145), and their [0.25 mm scan](https://doi.org/10.5281/zenodo.5035757) of the same man (**CC0**).
- MRI of the male and female pelvis and their outlines: **PelvicAtlas**, [Pinson et al.](https://doi.org/10.5281/zenodo.23049974) (**CC BY 4.0**), adapted.
- MRI of the spine: **open-access lumbosacral spine MRI dataset**, [Liu et al.](https://doi.org/10.6084/m9.figshare.c.7372564) (**CC BY 4.0**), adapted; the outlines are ours.
- MRI of the knee: **qDESS knee data**, [Barbieri et al.](https://zenodo.org/records/7034725) (**CC BY 4.0**), adapted; the outlines are ours.
- MRI of the male and female chest, abdomen and pelvis: **DEPICT-RH Multimodal-HC**, participants sub-044 and sub-002, [Hinge et al.](https://doi.org/10.1038/s41597-026-08157-4) (**CC BY 4.0**), adapted; the outlines are partly ours.
- MRI of the male and female legs and feet: **leg MRI of healthy volunteers**, [Rauf et al.](https://doi.org/10.5281/zenodo.17591604) (**CC BY 4.0**), adapted; the outlines are ours.
- MRI of the arms and hands, and close-ups of the shoulder, elbow, wrist, ankle and toes: **TotalSegmentator MRI dataset, version 3.0.0**, [Wasserthal and Akinci D'Antonoli](https://doi.org/10.5281/zenodo.22688334) (**CC BY 4.0**), adapted, and mirrored for the other side; the outlines are ours.
- Close-up MRI of the hip joint: **Seven Tesla MRI of the pelvis of 11 volunteers**, [Fortuin et al.](https://doi.org/10.5281/zenodo.3950592) (**CC BY 4.0**), adapted, and mirrored for the right side; the outlines are ours.
- MRI of the head and neck, also used for the close-up of the neck: **Head and Neck Anatomical and Field Map MRI Scans at 3T**, [Brierre et al.](https://doi.org/10.7910/DVN/NUUR9D) (**CC0**), adapted; the outlines are ours.
- The code may be used commercially under either licence, and the models under their licences, as long as they are credited (see `LICENSES/CREDITS.md`).
- Some parts of the model are the wrong size or missing: see [Known model issues](KNOWN_MODEL_ISSUES.md). Corrections are welcome. The parts we added or corrected are in [Changes to the model](MODEL_CHANGES.md).
- For education only, not for clinical decision-making.
