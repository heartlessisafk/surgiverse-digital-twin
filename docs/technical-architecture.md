# SurgiVerse 2.0 Technical Architecture

## Product Promise

SurgiVerse turns volumetric medical imaging into an inspectable, patient-specific surgical digital twin. The most important differentiator is the automated conversion pipeline, not the viewer alone.

## Layer Map

| Layer | Responsibility | Current Demo | Production Target |
| --- | --- | --- | --- |
| Hospital Data | CT/MRI DICOM ingestion | Sample case manifest | PACS/DICOMweb |
| Medical Imaging Engine | Slice sorting, HU conversion, spacing | Python pipeline interfaces | Validated DICOM parser |
| 3D Reconstruction | Voxel volume assembly | NumPy-ready code | Robust orientation/resampling |
| AI Segmentation | Organ/tumor/vessel masks | Adapter stubs + threshold fallback | TotalSegmentator, MONAI Label, nnUNet |
| Digital Twin | Mesh hierarchy and metadata | JSON manifest | Versioned GLB + graph assets |
| Simulation | Risk and route scoring | Demo route model | SOFA/PhysX tissue rehearsal |
| XR / Analytics | Browser planning workspace | Interactive canvas demo | Three.js/React + Unity XR |

## Clinical Safety Position

This repository is non-clinical research software. Any future clinical path would require validation datasets, model provenance, privacy controls, cybersecurity review, regulatory strategy, and clinician-in-the-loop verification.

