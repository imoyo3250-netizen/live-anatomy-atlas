import React from 'react';
import { X } from 'lucide-react';
import { IS_FEMALE } from '../data/body';
import { getReviewStats, MANIFEST } from '../lib/anatomyGraph';

interface CreditsModalProps {
  open: boolean;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ open, onClose }) => {
  if (!open) return null;
  const stats = getReviewStats();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-title"
    >
      <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto atlas-scroll rounded-xl border border-atlas-border bg-atlas-panel p-5 shadow-xl space-y-4 text-xs text-atlas-ink">
        <div className="flex items-center justify-between gap-2 border-b border-atlas-border pb-3">
          <h2 id="credits-title" className="text-lg font-serif font-semibold">
            Credits, Licence &amp; Data Audit
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits"
            className="p-1 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 leading-relaxed">
          <p className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-amber-950 font-medium">
            Educational use only — this atlas is designed for educational purposes only and must not be used for clinical decision-making.
          </p>

          <div>
            <div className="font-semibold">3D Model Attribution &amp; Licence</div>
            <p className="text-atlas-muted mt-0.5">
              Built with <strong>Z-Anatomy</strong> (commit{' '}
              <code className="font-mono text-atlas-ink">{MANIFEST.source.commit.slice(0, 10)}</code>,{' '}
              {MANIFEST.source.licence}) and <strong>BodyParts3D</strong>, © The Database Center for Life Science (DBCLS).
              The inner ears, ossicles and eardrums are from <strong>OpenEar</strong> (
              <a href="https://doi.org/10.1038/sdata.2018.297" target="_blank" rel="noreferrer" className="underline">
                Sieber et al., Scientific Data 2019
              </a>
              ), CC BY 4.0. The gyri and sulci of the cerebral cortex and its white matter are from{' '}
              <a href="https://brainder.org/research/brain-for-blender/" target="_blank" rel="noreferrer" className="underline">
                Brain for Blender
              </a>{' '}
              by Anderson M. Winkler (Brainder), CC BY-SA 3.0.
            </p>
          </div>

          {IS_FEMALE && (
            <div>
              <div className="font-semibold">Female Model</div>
              <p className="text-atlas-muted mt-0.5">
                Most parts are the male Z-Anatomy parts reshaped to her
                skeleton. Bones from <strong>BoneHub</strong> (
                <a href="https://doi.org/10.57967/hf/10464" target="_blank" rel="noreferrer" className="underline">Alavi &amp; Asseln 2026</a>;{' '}
                <a href="https://doi.org/10.1038/s41597-022-01905-2" target="_blank" rel="noreferrer" className="underline">
                  Andreassen et al., Scientific Data 2023
                </a>
                ), CC BY 4.0, changed. Lumbar vertebrae, breasts and some pelvic parts from the{' '}
                <a href="https://lod.humanatlas.io/ref-organ/united-female/latest" target="_blank" rel="noreferrer" className="underline">
                  Human Reference Atlas
                </a>
                , 3D reference organs, female (Visible Human), CC BY 4.0, changed. Pelvic parts from the <strong>Pilsen pelvic model</strong>, © 2025
                University of West Bohemia in Pilsen, MIT licence, changed (
                <a href={`${import.meta.env.BASE_URL}models-female/PILSEN-LICENCE.txt`} target="_blank" rel="noreferrer" className="underline">
                  full notice
                </a>
                ). Shared as a whole under CC BY-SA 4.0. The source of every part is in{' '}
                <a href={`${import.meta.env.BASE_URL}models-female/SOURCES.md`} target="_blank" rel="noreferrer" className="underline">
                  SOURCES.md
                </a>
                .
              </p>
              <p className="text-atlas-muted mt-1">
                The donor had six lumbar vertebrae; the top one is left out. The model stands 164 cm, against 157 cm in the donor&apos;s
                record, and the difference is unexplained. The CT scan is of a man. Her facts and quiz are the male ones changed to suit her, with 40 cards of her own.
              </p>
            </div>
          )}

          <div>
            <div className="font-semibold">CT Scan</div>
            <p className="text-atlas-muted mt-0.5">
              Participant 044 of the <strong>DEPICT-RH Multimodal-HC dataset</strong> (
              <a href="https://doi.org/10.1038/s41597-026-08157-4" target="_blank" rel="noreferrer" className="underline">
                Hinge et al., Scientific Data 2026
              </a>
              ), CC BY 4.0, via{' '}
              <a href="https://huggingface.co/datasets/DEPICT-RH/Multimodal-HC" target="_blank" rel="noreferrer" className="underline">
                Hugging Face
              </a>
              . A healthy 35-year-old man, scanned at low dose without contrast. The dataset's authors pixelated his face.
              Two reconstructions were joined, the table removed and the inside of the skull smoothed, then compressed for
              the web, with outlines renamed and linked to the atlas. The outlines were drawn by software, not for teaching,
              and can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Knee and foot: the <strong>Visible Human Female</strong>, a woman who gave her body to science.{' '}
              <a href="https://www.nlm.nih.gov/research/visible/visible_human.html" target="_blank" rel="noreferrer" className="underline">
                Courtesy of the U.S. National Library of Medicine
              </a>
              , which has not endorsed this atlas and may hold newer data. Each leg was turned to stand like the model,
              without stretching. The outlines are our own, drawn by AI and software, and can be wrong.
            </p>
          </div>

          <div>
            <div className="font-semibold">MRI Scan</div>
            <p className="text-atlas-muted mt-0.5">
              Brain: the <strong>human phantom dataset</strong>, Lüsebrink et al., Otto von Guericke University Magdeburg (
              <a href="https://doi.org/10.24352/UB.OVGU-2020-145" target="_blank" rel="noreferrer" className="underline">
                outlines
              </a>
              ,{' '}
              <a href="https://doi.org/10.5281/zenodo.5035757" target="_blank" rel="noreferrer" className="underline">
                scan
              </a>
              ), CC0. A healthy man who agreed to his scans being shared. Cut to the brain, turned to stand like the model
              without stretching, evened out in brightness, and smoothed to reduce grain. The outlines were drawn by software from another scan of the
              same man, not for teaching, and can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Pelvis: <strong>PelvicAtlas</strong>, Pinson, Savoye-Collet, Tuech and Lee (
              <a href="https://doi.org/10.5281/zenodo.23049974" target="_blank" rel="noreferrer" className="underline">
                data
              </a>
              ),{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">
                CC BY 4.0
              </a>
              . A healthy man and a healthy woman who agreed to open sharing. Turned to stand like the model without stretching,
              resampled, and smoothed to reduce grain. The outlines were made with software, corrected by hand and reviewed by a surgeon and a radiologist; we
              smoothed, renamed and linked them, and they can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Spine: <strong>lumbosacral spine MRI dataset</strong>, Liu, Zhang, Zhou, Xu, Chu and Jia (
              <a href="https://doi.org/10.6084/m9.figshare.c.7372564" target="_blank" rel="noreferrer" className="underline">
                data
              </a>
              ),{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">
                CC BY 4.0
              </a>
              . A healthy man and a healthy woman; the volunteers agreed to open sharing. Cropped to the spine, evened out in brightness, and smoothed to reduce grain. We drew the
              outlines with software, and they can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Knee: <strong>qDESS knee MRI data</strong>, Barbieri, Chaudhari, Moran, Gold, Hargreaves and Kogan (
              <a href="https://zenodo.org/records/7034725" target="_blank" rel="noreferrer" className="underline">
                data
              </a>
              ),{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">
                CC BY 4.0
              </a>
              . Both knees of one healthy volunteer, whose sex is not given. We reduced the grain, resampled the slices and
              evened out the brightness. We drew the outlines with software, and they can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Chest and abdomen: <strong>DEPICT-RH Multimodal-HC dataset</strong>, participants 044 and 002 (
              <a href="https://doi.org/10.1038/s41597-026-08157-4" target="_blank" rel="noreferrer" className="underline">
                Hinge et al., Scientific Data 2026
              </a>
              ),{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">
                CC BY 4.0
              </a>
              . A healthy man, the same one as in the CT, and a healthy woman. We joined the four blocks of each scan, evened out the
              brightness, reduced the grain, and left out the arms and head. The outlines combine the dataset&apos;s own, drawn by software, with ours, and they can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Legs and feet: <strong>MRI Validation of Length-Based Scaling of Musculoskeletal Models</strong> (
              <a href="https://doi.org/10.5281/zenodo.17591604" target="_blank" rel="noreferrer" className="underline">
                Rauf et al., Friedrich-Alexander-Universität Erlangen-Nürnberg
              </a>
              ),{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">
                CC BY 4.0
              </a>
              . A healthy man and a healthy woman. We joined the five parts of each scan, turned them slightly to stand like the model, widened the gap
              between the legs, evened out the brightness and reduced the grain. We drew the outlines with software, and they can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Arms and hands, and the close-ups of the ankle and toes: <strong>TotalSegmentator MRI dataset, version 3.0.0</strong> (
              <a href="https://doi.org/10.5281/zenodo.22688334" target="_blank" rel="noreferrer" className="underline">
                Wasserthal and Akinci D&apos;Antonoli
              </a>
              ),{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">
                CC BY 4.0
              </a>
              . Both arms of one hospital patient, whose sex and reason for the scan are not given, and the left shoulder of another, a woman, mirrored to stand for the right. The elbow, wrist and hand are the right ones of three more patients, mirrored to stand for the left. The ankle is a left one and the toes are right ones, from two more patients, each mirrored for the other side. We left out the head, evened out the
              brightness, reduced the grain and resampled the slices. We drew the outlines with software, and they can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Close-up of the hip joint: <strong>Seven Tesla MRI of the pelvis of 11 volunteers</strong> (
              <a href="https://doi.org/10.5281/zenodo.3950592" target="_blank" rel="noreferrer" className="underline">
                Fortuin et al., PLOS ONE 2020
              </a>
              ),{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">
                CC BY 4.0
              </a>
              . The left hip of one volunteer, whose sex is not given, mirrored to stand for the right. We combined the echoes, evened out
              the brightness and reduced the grain. We drew the outlines with software, and they can be wrong.
            </p>
            <p className="text-atlas-muted mt-1.5">
              Head and neck, and the close-up of the neck: <strong>Head and Neck Anatomical and Field Map MRI Scans at 3T</strong> (
              <a href="https://doi.org/10.7910/DVN/NUUR9D" target="_blank" rel="noreferrer" className="underline">
                Brierre et al., 2026
              </a>
              ),{' '}
              <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer" className="underline">
                CC0
              </a>
              . One healthy volunteer, whose sex and age are not given, with the face removed by the authors. We evened out the brightness
              and reduced the grain. We drew the outlines with software, and they can be wrong.
            </p>
          </div>

          <div>
            <div className="font-semibold">MRCS Curated Dataset</div>
            <p className="text-atlas-muted mt-0.5">
              <strong>{stats.totalRecords}</strong> curated structures across all body regions containing{' '}
              <strong>{stats.totalFacts}</strong> referenced anatomical facts, nerve lesion maps, and interactive quiz questions.
            </p>
          </div>

          <div>
            <div className="font-semibold">Open Source</div>
            <p className="text-atlas-muted mt-0.5">
              Application source code and repeatable export scripts are published openly in compliance with Z-Anatomy&apos;s share-alike licence terms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
