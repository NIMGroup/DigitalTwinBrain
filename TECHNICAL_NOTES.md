# Digital Twin Brain 3.0

A browser-local research demonstration that keeps public reference data separate from synthetic dynamics.

## Data actually loaded

- MNI152 2009 surface distributed by NiiVue / Surf Ice. Quadratic mesh simplification preserves 40,000 triangles; smooth normals are computed from the actual geometry.
- Paired ICBM2009a T1/T2 templates, downsampled to 2 mm and quantized to 8-bit display volumes. Affines are retained.
- HCP842 / DIPY Advanced Atlas of 80 Bundles: ten displayed groups (CC, CST, AF, cingulum, IFOF, ILF, SLF, UF, OR, FPT). At most 120 actual streamlines per source, arc-length resampled to 33 nodes. No mirrored or generated streamlines. Along-tract values are geometry of the displayed subset, not FA, MD, FWF or axon counts.
- Three PET receptor maps from Hansen et al., Nature Neuroscience 2022: 5-HT2A altanserin (n=19), GABA-A flumazenil (n=6), D1 SCH23390 (n=13). Normalization is within tracer; zero source coverage is masked.
- Allen Human Brain Atlas HTR2A microarray probe 1028606: 3,702 discrete measurements, six post-mortem donors. Donor-balanced summaries are shown. No MNI interpolation or single-cell spatial transcriptomic claim.
- Allen Cell Types human specimen 488386504, reconstruction file 623320234: actual SWC morphology. RCSB PDB 6A93 chain A: C-alpha trace of an engineered 5-HT2AR crystal construct. These have independent local coordinates and are not the same donor as the whole-brain atlas.

## Model implementation and research boundaries

The local engine is a 24-node phase-amplitude oscillator demonstration. 22 display seed positions are AAL centroids, two are manual brainstem pathway landmarks. The structural weights, signals, sensor positions, virtual interventions and game are educational simulations. Static PET is not a dynamic observation channel. Missing genome, epigenome and metabolome have no fabricated values. Microcircuit connectivity is explicitly schematic.

The probability workbench implements a uniform discrete 21×21 parameter prior and an independent Gaussian likelihood on synthetic phase-speed observations. It uses a 72/28 chronological fit/holdout split. The grid resolution is ΔG=0.06 and Δω=0.012. It is inspired by probabilistic modeling discussed in VBI; it does not execute TVB, VBI, SBI or molecular mean-field packages. Eight-member counterfactual envelopes are not validated clinical intervals.

Reference coordinates are RAS+ mm. The display transformation is `[x/72,(z-7)/72,(y+16)/72]`. Different MNI atlases are overlaid for reference-space exploration, without a patient registration claim. AAL labels are nearest-neighbor sampled with a maximum 4 mm extension and are only orientation aids.

## Reproduce

```bash
python -m pip install numpy scipy nibabel fast-simplification
python scripts/fetch-reference-data.py /path/to/atlas-raw
python scripts/prepare-atlas.py /path/to/atlas-raw
node scripts/check.mjs
node scripts/check-reference.mjs
```

Source URLs, original and derivative SHA-256 hashes, coordinate conventions, processing and limitations are in `docs/data/provenance.json`. No external requests or medical data upload are required at runtime. The source repository excludes large original input archives; all compact display derivatives are versioned.

## Attribution

Hansen receptor derivatives: CC BY-NC-SA 4.0, used for non-commercial research demonstration. DIPY's distributed bundle derivative: CC BY 4.0; upstream HCP842: CC BY-SA 4.0. Retain original notices and source terms for all data. NiiVue BSD notice is included. Allen data are subject to Allen Institute Terms of Use and citation policy. PDB archive data follow wwPDB CC0 with source attribution.

HCP acknowledgment: Data were provided in part by the Human Connectome Project, WU-Minn Consortium (Principal Investigators: David Van Essen and Kamil Ugurbil; 1U54MH091657), funded by the 16 NIH Institutes and Centers that support the NIH Blueprint for Neuroscience Research, and by the McDonnell Center for Systems Neuroscience at Washington University.

Primary research references are embedded in the application's scientific evidence panel, including 2025 VBI, molecular mean-field and stimulation studies, and the November 2026 Nature Biomedical Engineering study of phenotype–expotype brain twins. The application's code and numerical demonstrations do not claim to reproduce those clinical or population results.
