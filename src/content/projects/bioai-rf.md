---
title: BioAI Reliability Framework
shortDescription: "Conducted independent computational biomedical research investigating the robustness and predictive reliability of deep learning models for medical image classification under controlled image degradation."
detailDescription: "An independent computational biomedical research project investigating the robustness and predictive reliability of deep learning models for medical image classification under controlled image corruption, supported by a reproducible research software framework."
displayOrder: 0
category: AI / Automation
status: shipped
statusLabel: Phase I study complete
visible: true
detailPage: true
role: "Independent computational biomedical research, experimental design, machine learning research engineering, scientific evaluation, and research communication."
technologies: ["Python", "PyTorch", "torchvision", "CUDA", "ResNet-18"]
engineeringHighlights:
  - "Designed a matched-seed experimental protocol and reproducible research framework, evaluating six trained models across 16 benchmark conditions. Characterized the trade-offs between classification performance, discrimination, and predictive confidence through 59,904 prediction records."
linksHeading: Research materials and reproducibility
links:
  - label: Read academic manuscript
    href: https://github.com/valentinojosh/BioAI-RF/blob/cbd35ec44a24a612e211159d436c994d69fd4a96/results/phase_i/manuscript.pdf
    kind: documentation
    detailOnly: true
  - label: View technical report
    href: https://github.com/valentinojosh/BioAI-RF/blob/cbd35ec44a24a612e211159d436c994d69fd4a96/docs/technical-report.pdf
    kind: documentation
    detailOnly: true
  - label: View supplementary materials
    href: https://github.com/valentinojosh/BioAI-RF/blob/cbd35ec44a24a612e211159d436c994d69fd4a96/results/phase_i/supplement.pdf
    kind: documentation
    detailOnly: true
  - label: Read the reproduction guide
    href: https://github.com/valentinojosh/BioAI-RF/blob/cbd35ec44a24a612e211159d436c994d69fd4a96/docs/reproduction.md
    kind: documentation
    detailOnly: true
  - label: View on GitHub
    href: https://github.com/valentinojosh/BioAI-RF
    kind: source
deployment: not-deployed
deploymentNote: "Completed Phase I study with an academic manuscript, technical report, scientific supplement, and an open-source research software framework."
image: ../../media/projects/bioai-rf-robustness.png
imageAlt: "Conventional and Gaussian-augmented training across noise, blur, and reduced contrast, with both strategies nearing 53% balanced accuracy at the strongest contrast reduction."
screenshotGallery:
  primaryCaption: "Mean balanced accuracy across three matched seeds per strategy. Shading shows one standard deviation across seeds. Severity zero denotes original images. Reduced contrast was held out of training augmentation. From Josh Valentino’s Phase I manuscript (Figure 1)."
  supporting:
    - image: ../../media/projects/bioai-rf-experiment-lifecycle.png
      alt: "Six stages connect input verification, experiment registration, recoverable training, frozen evaluation, metric verification, and reporting."
      caption: "The framework records dataset and checkpoint identities so evaluation and reporting can be traced to the registered run. From Josh Valentino’s BioAI-RF Technical Report (Figure 1)."
    - image: ../../media/projects/bioai-rf-ranking-and-decisions.png
      alt: "Under the strongest contrast reduction, augmented seed 42 reaches 0.9492 AUROC and correctly classifies two of 234 normal images at the fixed decision rule."
      caption: "One illustrative run at contrast severity five. The augmented seed-42 classifier reached 0.9492 AUROC and 50.43% balanced accuracy at the fixed decision rule across 624 positions. From Josh Valentino’s Phase I manuscript (Figure 2)."
---

## Investigating robustness in medical imaging

BioAI-RF investigates how controlled image degradation affects classification decisions, the ranking of prediction scores, and the reliability of predicted confidence. Phase I used PneumoniaMNIST chest radiographs and corresponding MedMNIST-C test conditions to study binary pneumonia classification under Gaussian noise, Gaussian blur, and reduced contrast.

## Controlled experimental design

I designed a comparison between conventional clean training and Gaussian noise and blur augmentation using three matched random-seed pairs of randomly initialized ResNet-18 classifiers. I audited dataset integrity and corrected eight exact training–validation image overlaps, leaving 516 validation images. Each run contributed the checkpoint with the lowest loss on clean validation images.

Frozen evaluation used the original images and five severity levels for each corruption family. Reduced contrast was held out of training augmentation. Six models across 16 conditions yielded 96 model–condition combinations and 59,904 prediction records from repeated evaluations of 624 official test positions. The analysis compared balanced accuracy, discrimination, confidence, and calibration.

## Reproducible research software engineering

The framework uses experiment manifests to connect verified data, training configurations, checkpoint identities, and evaluation records. It supports recovery from a completed training epoch, frozen evaluation, and recalculation of reported metrics from saved probabilities. Experiment-specific outputs keep new runs separate from historical evidence.

I directed the research, developed and approved the experimental specifications, ran the definitive training, and oversaw verification. I used structured prompts with Codex and ChatGPT to support implementation, testing, analysis, visualization, and documentation. The manuscript and technical report describe the workflow.

## Scientific findings and reliability trade-offs

Under the strongest withheld contrast reduction, mean AUROC increased from 0.8250 to 0.8790 with Gaussian augmentation, while balanced accuracy at the fixed decision rule stayed near 53% for both strategies. Conventional training retained higher absolute mean balanced accuracy on clean images and across all three corruption families. Across corrupted conditions, errors made with at least 90% confidence rose from 11.36% to 13.69% of all predictions.

Augmented models lost fewer balanced-accuracy points under Gaussian blur relative to their own clean baseline. A subsequent replay of the benchmark’s RGB-to-grayscale processing reproduced a difference in effective Gaussian noise strength between training and testing. Its effect on classification remained unresolved.

## Research scope and scientific transparency

The findings apply to one benchmark, one architecture, one training augmentation recipe, and three matched seed pairs. Patient-level independence could not be established. The work characterizes benchmark behavior under controlled degradation. Clinical validity would require separate evidence.
