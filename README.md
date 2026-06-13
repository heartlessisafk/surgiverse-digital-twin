# SurgiVerse 2.0

SurgiVerse 2.0 is a showable, non-clinical prototype for patient-specific surgical digital twins. It presents the complete vision:

```text
Hospital Data -> Imaging Engine -> 3D Reconstruction -> AI Segmentation
-> Digital Twin Generator -> Simulation Engine -> XR / Analytics Platform
```

The current build includes:

- A polished browser planning workspace in `app/`
- An interactive patient twin viewer with layer toggles, slice inspection, risk mode, and route visualization
- A Python pipeline skeleton in `pipeline/` that maps the real engineering path from DICOM to GLB-ready twins
- Sample patient metadata in `data/sample_patient/`

This is research/demo software only. It is not a medical device, diagnosis engine, or clinical planning tool.

## Run The Demo

```bash
cd surgiverse-2.0
npm run start
```

Open `http://localhost:4173`.

## Architecture

1. DICOM ingestion with `pydicom`
2. Volume stacking with `numpy`
3. HU conversion and threshold masks
4. AI segmentation adapter for TotalSegmentator / MONAI / nnUNet
5. Mesh generation using Marching Cubes
6. GLB export for browser, Unity, and XR handoff
7. Vessel graph and surgical route scoring
8. Automated planning report generation

## Roadmap

- Month 1: robust DICOM to NumPy volume
- Month 2: TotalSegmentator integration
- Month 3: Marching Cubes to GLB export
- Month 4: React / Three.js production viewer
- Month 5: anatomy assistant and report generator
- Month 6: surgical route planning engine
- Month 7+: Unity XR rehearsal
- Month 8+: SOFA tissue physics

