# Credits & Licences

This application is for education and is **not** intended for clinical decision-making.

The code and the 3D models have separate licences. The code may be used commercially under the GPL or CC BY-SA 4.0, and the models under their CC BY-SA 4.0 and CC BY 4.0 licences, with the credits below.

## 3D Anatomical Model
- **Z-Anatomy** (https://github.com/Z-Anatomy/Models-of-human-anatomy)
  - Source archive: `Z-Anatomy.zip` (`Startup.blend`)
  - Commit: `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`
  - SHA-256: `e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736`
  - Licence: **CC BY-SA 4.0** for the whole-body models. Its kidney and inner ear models, which were non-commercial, are replaced (see below).
  - Adapted for this atlas: exported by layer and region, and compressed for the web. The patellar ligament was rebuilt and the lower ends of the quadriceps muscles trimmed to match, with the quadriceps tendon separated from them. Four bursae and the flexor retinaculum on each side were rebuilt because they were in the wrong place. The masseter and pterygoid muscles were thickened, the maxillary sinuses enlarged, sockets for the third molars cut into the jaws with bone added around them and the palatine bones trimmed to match, the nasopharynx widened, and tendon marked on 35 more muscles on each side. The vagus nerves were rerouted, the lungs and pleura hollowed to fit the pericardium, the aortic arch and the subclavian arteries, the trachea dented beside the arch, the descending aorta moved clear of the heart, the back of the heart moved in front of the oesophagus, the diaphragm and liver hollowed under the heart, the thymus moved in front of the pericardium, the superficial palmar arch, its veins and the vessels that join them were moved in front of the flexor tendons, the hepatic and gastroduodenal arteries were moved beside the bile ducts, the bowel, ureters, testicular and iliac vessels and the nerves of the lumbar plexus were moved so that they run into psoas major and each other less, the gastro-omental vessels and nodes were moved to the edge of the stomach, the stomach, spleen and left suprarenal gland were reshaped to fit their neighbours, vessels were moved out of the stomach, the left brachiocephalic vein was moved out of the strap muscles and the left main bronchus off the pericardium, vessels of the chest were moved out of the sternum, the right main bronchus and the lungs, which were hollowed to fit, the vessels and nerves of the arm, forearm, leg and heel were moved out of the muscles and bones around them, the vessels and nerves of the thigh and knee were moved out of the muscles around them, which were hollowed to fit, and the descending genicular artery was separated from the superior medial genicular artery, palmaris longus was cut off where the palmar aponeurosis starts, the median nerve and the palmar branch of the ulnar nerve were rerouted at the wrist, the sural nerves and small saphenous veins were moved outwards beside the ankle, the inferior extensor retinacula were replaced by the Y-shaped band that Z-Anatomy names as another part, and the bile duct was widened and separated from the cystic duct. The olecranon bursae, ulnar bursae, palmar aponeuroses, thenar and hypothenar fasciae, vocal ligaments, vocal folds, adenoid, recurrent laryngeal nerves, thoracic duct, right lymphatic duct and its three trunks, vestibular folds, vestibular ligaments, cricopharyngeal ligament, third molars, finger and thumb pulleys, fibular retinacula, tendon sheaths of the toes, hepatic ducts, right and left hepatic arteries, cystic artery, pericardium, anterior mitral and tricuspid leaflets and second papillary muscle of the left ventricle were added. The bowel was divided into its named parts and the conus elasticus renamed (see `MODEL_CHANGES.md`).
- Other models that Z-Anatomy lists as references:
  - "Cranial Nerves and Foramina", University of Dundee, Centre for Anatomy and Human Identification: **CC BY 4.0**
- **Cerebral cortex and white matter:** "Brain for Blender", Anderson M. Winkler (Brainder), https://brainder.org/research/brain-for-blender/, licensed under **CC BY-SA 3.0** (https://creativecommons.org/licenses/by-sa/3.0/), attributed via Z-Anatomy
  - Used: the 63 gyri and sulci of the cerebral cortex (Z-Anatomy's "Neo-cortex" collection) and the white matter of the telencephalon
  - Z-Anatomy credits these as "Brainder" and "White matter", University of Washington. Brainder is Anderson Winkler's site; according to Z-Anatomy issue #7 he was never at the University of Washington.
  - Shared here under CC BY-SA 4.0 with the rest of the models, which CC BY-SA 3.0 section 4(b) allows.
- **BodyParts3D**, © The Database Center for Life Science (DBCLS), attributed via Z-Anatomy.
- **Kidneys:** BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (https://lifesciencedb.jp/bp3d/, https://creativecommons.org/licenses/by/4.0/)
  - Source archive: `partof_BP3D_4.0_obj_99.zip`, parts FJ3145 (left kidney, FMA7205) and FJ3147 (right kidney, FMA7204)
  - SHA-256: `1fba9424c85fafa28ccebf939fd4a6b36cce216f51ae5936f790b0419cccee11`
  - Adapted for this atlas: scaled and placed on the vertebrae, ribs, renal vessels and ureters of Z-Anatomy, turned to the textbook angles and nudged up to 3 mm clear of their neighbours. They replace the "Kidney" model by Lissie Cowley (CC BY-NC 4.0) that came with Z-Anatomy.
- **Renal pelves and intrarenal arteries and veins:** drawn for this atlas from textbook descriptions, fitted to the kidneys above and to the renal vessels and ureters of Z-Anatomy. Shared under **CC BY-SA 4.0** with the rest of the models. Nothing in them comes from the non-commercial kidney model.
- **Inner ears, ossicles and eardrums:** OpenEar, Sieber D., Erfurt P., John S. et al., "The OpenEar library of 3D models of the human temporal bone based on computed tomography and micro-slicing", Scientific Data 6, 180297 (2019), https://doi.org/10.1038/sdata.2018.297, licensed under **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Source: Zenodo record 1473724, `ZETA.zip`, MD5 `66fc062426086d2757e837593fd548e5`
  - Used: the labyrinth (split into cochlea and vestibule with the semicircular canals), malleus, incus, stapes and tympanic membrane of specimen ZETA
  - Adapted for this atlas: mirrored for the left ear, scaled by 6%, placed on the facial and vestibulocochlear nerves and temporal bones of Z-Anatomy, and simplified for the web. They replace the "Anatomy of the Inner Ear" models of the University of Dundee School of Medicine (CC BY-NC-SA 4.0) that came with Z-Anatomy.
  - The cochlear and vestibular nerves are drawn for this atlas and shared under **CC BY-SA 4.0**. The temporal bones of Z-Anatomy are raised over the superior semicircular canals (the arcuate eminences).

## Female Model
Files in `public/models-female/`. Shared as a whole under **CC BY-SA 4.0**. The donor had six lumbar vertebrae and the top one is left out. The model stands 164 cm, against 157 cm in the record; the difference is unexplained.
- **Z-Anatomy**, CC BY-SA 4.0, https://github.com/Z-Anatomy/Models-of-human-anatomy, as adapted in Live Anatomy Atlas (see the atlas `LICENSES/CREDITS.md` for its own sources).
- **BoneHub**, female subject, CC BY 4.0: Alavi & Asseln 2026, https://doi.org/10.57967/hf/10464; Andreassen et al. 2023, Scientific Data, https://doi.org/10.1038/s41597-022-01905-2. Changed: size-corrected, stood up, smoothed on to atlas bones, one arm mirrored.
- **Human Reference Atlas (HRA)**, 3D reference organs, female (Visible Human), CC BY 4.0, https://lod.humanatlas.io/ref-organ/united-female/latest. Changed: reshaped and moved.
- **Pilsen pelvic model**, MIT, (c) 2025 University of West Bohemia in Pilsen. The notice is in `PILSEN-LICENCE.txt` and must travel with the files. Changed: reshaped.
- **BodyParts3D**, (c) The Database Center for Life Science, CC BY 4.0 (kidneys).
- **OpenEar**, Sieber et al. 2019, https://doi.org/10.1038/sdata.2018.297, CC BY 4.0 (ear parts).
- **Brain for Blender**, Anderson M. Winkler, CC BY-SA 3.0 (cortex and white matter), used under CC BY-SA 4.0.

The Pilsen MIT notice is in `public/models-female/PILSEN-LICENCE.txt`, and the source of each part in `SOURCES.md` beside it.

## Skin Charts
- Drawn for this atlas by `scripts/make_arm_skin_chart.py`, `scripts/make_leg_skin_chart.py` and `scripts/make_trunk_skin_chart.py`, following the skin areas taught in Moore's *Clinically Oriented Anatomy*, *Gray's Anatomy for Students* and TeachMeAnatomy. No published picture was copied or traced.

## CT Scan
- **DEPICT-RH Multimodal-HC** (https://huggingface.co/datasets/DEPICT-RH/Multimodal-HC), Hinge et al., Scientific Data 2026 (https://doi.org/10.1038/s41597-026-08157-4)
  - Scan: participant `sub-044`, a healthy volunteer, low dose without contrast, face pixelated by the authors, in `public/ct/depict-044/`
  - Licence: **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Adapted for this atlas: two reconstructions joined at 1.5 mm, the table removed, the inside of the skull smoothed, compressed to 8-bit images. The dataset's TotalSegmentator outlines were cleaned of stray specks, renamed and linked to atlas parts.

## MRI Scan
- **Human phantom dataset**, Lüsebrink et al., Otto von Guericke University Magdeburg (https://doi.org/10.24352/UB.OVGU-2020-145)
  - Scan: T1 at 0.25 mm, 7 tesla, of the same healthy man, who agreed to public sharing (Lüsebrink et al., Scientific Data 2017, https://doi.org/10.5281/zenodo.5035757, CC0), shown at 0.4 mm in `public/mri/human-phantom-brain-250um/`. Its outlines were drawn on the 0.7 mm scans in this dataset and moved over
  - Licence: **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/)
  - Adapted for this atlas: cut to the brain, turned without stretching, brightness evened out, fine grain smoothed, compressed to 8-bit images. The dataset's FreeSurfer outlines were moved over from session 5124, the brainstem split in three, renamed and linked to atlas parts.
- **PelvicAtlas** version 1.0, Pinson J, Savoye-Collet C, Tuech J-J, Lee P (https://doi.org/10.5281/zenodo.23049974)
  - Scans: T2, a healthy man in `public/mri/pelvic-atlas-male/` and a healthy woman in `public/mri/pelvic-atlas-female/`, who agreed to open sharing
  - Licence: **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Adapted for this atlas: turned without stretching, resampled to 0.8 mm, fine grain smoothed, compressed to 8-bit images. The dataset's outlines were smoothed, kept to one per point, renamed and linked to atlas parts; the woman's left superior and inferior gluteal arteries, whose names are swapped in the source, were swapped back.
- **An open-access lumbosacral spine MRI dataset with enhanced spinal nerve root structure resolution**, Liu J, Zhang W, Zhou Y, Xu L, Chu Y-H, Jia F (https://doi.org/10.6084/m9.figshare.c.7372564)
  - Scans: `sub-12`, T2, a healthy man, in `public/mri/fudan-spine-male/`, and `sub-06`, T2, a healthy woman, in `public/mri/fudan-spine-female/`. The dataset says its volunteers agreed in writing to open sharing
  - Licence: **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Adapted for this atlas: cropped to the spine, brightness evened out, fine grain smoothed, compressed to 8-bit images. The outlines are ours, drawn with software from hand-placed points.
- **Data from: A Method for Measuring B0 Field Inhomogeneity using Quantitative DESS (qDESS)**, Barbieri M, Chaudhari AS, Moran CJ, Gold GE, Hargreaves BA, Kogan F (https://zenodo.org/records/7034725; paper https://doi.org/10.1002/mrm.29465)
  - Scans: `sub2`, both knees, first echo, one healthy volunteer whose sex is not given, in `public/mri/stanford-qdess-knee/` (right) and `public/mri/stanford-qdess-knee-left/`
  - Licence: **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Adapted for this atlas: grain reduced, the slices, 1.4 mm apart, resampled to 0.4 mm, brightness evened out, compressed to 8-bit images. The outlines are ours, drawn with software from hand-placed points on the right knee, then carried over to the left and corrected.
- **DEPICT-RH Multimodal-HC** (https://huggingface.co/datasets/DEPICT-RH/Multimodal-HC), Hinge et al., Scientific Data 2026 (https://doi.org/10.1038/s41597-026-08157-4)
  - Scans: T1 Dixon, water picture, chest to hips: participant `sub-044`, a healthy man, in `public/mri/depict-044-male/`, and participant `sub-002`, a healthy woman, in `public/mri/depict-002-female/`
  - Licence: **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Adapted for this atlas: four blocks joined, brightness evened out, resampled to 1.3 mm, fine grain smoothed, arms and head left out, compressed to 8-bit images. The outlines combine the dataset's TotalSegmentator outlines on the MRI and on each person's CT with our own, drawn with software from hand-placed points.
- **Magnetic Resonance Imaging Validation of Length-Based Scaling of Musculoskeletal Models Using Opensim and Addbiomechanics for Walking**, Rauf N, Amon P, Stuprich C, Laun F B, Koelewijn A, Friedrich-Alexander-Universität Erlangen-Nürnberg (https://doi.org/10.5281/zenodo.17591604)
  - Scans: both legs from the hips to the feet of two healthy volunteers. Volunteer 9, a man: `public/mri/volunteer-legs-male/`, `public/mri/volunteer-legs-male-right/`, `public/mri/volunteer-legs-male-left/` and `public/mri/volunteer-feet-male/`. Volunteer 1, a woman: `public/mri/volunteer-legs-female/`, `public/mri/volunteer-legs-female-right/`, `public/mri/volunteer-legs-female-left/` and `public/mri/volunteer-feet-female/`. The files do not give their sex; it was read from the pelvis on the scan
  - Licence: **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Adapted for this atlas: the five parts of each scan lined up and joined, turned slightly to stand like the model, the gap between the legs widened, brightness evened out, grain reduced, resampled to between 0.71 and 1.35 mm, compressed to 8-bit images. The outlines are ours, drawn with software from hand-placed points.
- **TotalSegmentator MRI dataset, version 3.0.0**, both arms (scan s1246), a left shoulder (scan s0119), a right elbow (scan s0154), a right wrist (scan s0461), a right hand (scan s0078), a left ankle (scan s0134) and a right forefoot (scan s0098), Wasserthal J, Akinci D'Antonoli T (https://doi.org/10.5281/zenodo.22688334)
  - Used for: `public/mri/totalseg-arms`; `public/mri/totalseg-shoulder-left`, and mirrored to stand for a right one in `public/mri/totalseg-shoulder-right`; `public/mri/totalseg-elbow-right`, `public/mri/totalseg-wrist-right` and `public/mri/totalseg-hand-right`, and mirrored to stand for left ones in `public/mri/totalseg-elbow-left`, `public/mri/totalseg-wrist-left` and `public/mri/totalseg-hand-left`; `public/mri/totalseg-ankle-left` and `public/mri/totalseg-toes-right`, and mirrored to stand for the other side in `public/mri/totalseg-ankle-right` and `public/mri/totalseg-toes-left`
  - Licence: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
  - Adapted for this atlas: cut to the arms and the trunk between them, below the chin; brightness scaled, grain reduced, resampled to 1.33 mm, compressed to 8-bit images. The outlines are ours, drawn with software from hand-placed points.
- **Seven Tesla MRI of the pelvis of 11 volunteers** (https://doi.org/10.5281/zenodo.3950592), Fortuin et al., PLOS ONE 2020 (https://doi.org/10.1371/journal.pone.0236884)
  - Scan: volunteer `VOL11`, left hip joint, in `public/mri/pelvis-7t-hip-left/`, and the same hip mirrored to stand for a right one in `public/mri/pelvis-7t-hip-right/`
  - Licence: **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/)
  - Adapted for this atlas: cut to one hip, echoes combined, brightness evened out, grain reduced, resampled to 0.44 mm, mirrored for the right side, compressed to 8-bit images. The outlines are ours, drawn with software from hand-placed points.
- **Head and Neck Anatomical and Field Map MRI Scans at 3T**, Brierre T, Stockmann J, Guerin B, Harvard Dataverse 2026 (https://doi.org/10.7910/DVN/NUUR9D)
  - Scan: `b0db_019`, T1, one healthy volunteer whose sex and age are not given, in `public/mri/harvard-t1-head-neck/`, and the neck of the same scan in `public/mri/harvard-t1-neck/`. The face was removed by the dataset's authors
  - Licence: **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/)
  - Adapted for this atlas: brightness evened out, grain reduced, resampled to 0.67 mm (the neck to 0.5 mm), compressed to 8-bit images. The outlines are ours, drawn with software from hand-placed points.

## Application Source Code
- Application code, data validation scripts, and Blender export scripts are licensed under **GPL-3.0-or-later** (version 3 of the GNU General Public License, full text in `LICENSE`, or, at your option, any later version) **or CC BY-SA 4.0** (full text in `LICENSES/CC-BY-SA-4.0.txt`), at your choice. SPDX: `GPL-3.0-or-later OR CC-BY-SA-4.0`.
- The CC BY-SA 4.0 option is offered so that the code meets Z-Anatomy's request that apps using its models share their code under CC BY-SA.
