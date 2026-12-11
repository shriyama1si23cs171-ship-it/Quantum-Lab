# REFERENCE CATALOG
# Quantum Kernels: When Do They Stop Being Useful?
# Verified against project documentation
# ===================================================

## VERIFIED REFERENCES (Used in project documentation)

[1] V. Havlíček, A. D. Córcoles, K. Temme, A. W. Harrow, A. Kandala,
    J. M. Gambetta, and J. M. Chow,
    "Supervised learning with quantum-enhanced feature spaces,"
    *Nature*, vol. 567, pp. 209–212, Mar. 2019.
    DOI: 10.1038/s41586-019-0980-2
    URL: https://www.nature.com/articles/s41586-019-0980-2
    **Relevance**: Introduces ZZFeatureMap and fidelity quantum kernel.
    Directly used in this project (ZZFeatureMap is the primary feature map).

[2] J. Kübler, S. Buchholz, and B. Schölkopf,
    "The inductive bias of quantum kernels,"
    in *Advances in Neural Information Processing Systems 34 (NeurIPS 2021)*,
    pp. 12661–12673, 2021.
    arXiv: 2106.03747
    URL: https://arxiv.org/abs/2106.03747
    **Relevance**: Proves that quantum kernels with standard feature maps do not
    provide advantage over classical kernels without additional structural assumptions.

[3] M. Schuld and N. Killoran,
    "Quantum machine learning in feature Hilbert spaces,"
    *Physical Review Letters*, vol. 122, no. 4, p. 040504, Feb. 2019.
    DOI: 10.1103/PhysRevLett.122.040504
    URL: https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.122.040504
    **Relevance**: Establishes connection between quantum feature maps and
    kernel methods; motivates fidelity kernel approach.

[4] S. Thanasilp, S. Wang, M. Cerezo, and Z. Holmes,
    "Exponential concentration and untrainability in quantum kernel methods,"
    arXiv:2208.11060, Aug. 2022.
    URL: https://arxiv.org/abs/2208.11060
    **Relevance**: Central theoretical basis for the concentration hypothesis
    investigated in this project. Proves exponential concentration under
    global measurements and high-dimensional circuits.

[5] O. Roy and M. Vetterli,
    "The effective rank: A measure of effective dimensionality,"
    in *Proc. 15th European Signal Processing Conference (EUSIPCO)*, 2007.
    **Relevance**: Provides the effective rank formula used in kernel.py:
    eff_rank = exp(H(p)) where H is Shannon entropy of normalized eigenspectrum.
    NOTE: Project documentation cites "Roy & Cover (2007)" but the correct
    citation is Roy & Vetterli (2007). Cover is a different author (Cover & Thomas,
    Elements of Information Theory).

---

## SOFTWARE CITATIONS

[S1] Qiskit contributors,
    "Qiskit: An Open-source Framework for Quantum Computing," 2023.
    DOI: 10.5281/zenodo.2573505
    Installed version: 2.6.2

[S2] Qiskit Machine Learning contributors,
    "Qiskit Machine Learning," 2023.
    URL: https://github.com/qiskit-community/qiskit-machine-learning
    Installed version: 0.9.1

[S3] F. Pedregosa et al.,
    "Scikit-learn: Machine Learning in Python,"
    *Journal of Machine Learning Research*, vol. 12, pp. 2825–2830, 2011.
    Installed version: 1.9.1

---

## RECOMMENDED ADDITIONAL REFERENCES (For stronger IEEE paper)

[R1] H.-Y. Huang, M. Broughton, M. Mohseni, et al.,
    "Power of data in quantum machine learning,"
    *Nature Communications*, vol. 12, p. 2631, 2021.
    DOI: 10.1038/s41467-021-22539-9
    **Why needed**: Establishes when quantum kernels can offer advantage
    (geometric difference between quantum and classical feature spaces).

[R2] Y. Liu, S. Arunachalam, and K. Temme,
    "A rigorous and robust quantum speed-up in supervised machine learning,"
    *Nature Physics*, vol. 17, pp. 1013–1017, 2021.
    DOI: 10.1038/s41567-021-01287-z
    **Why needed**: Shows conditions under which quantum kernels provably
    outperform classical; important context for null results.

[R3] B. Schölkopf and A. J. Smola,
    "Learning with Kernels: Support Vector Machines, Regularization,
    Optimization, and Beyond,"
    MIT Press, 2002. ISBN: 9780262194754
    **Why needed**: Classical kernel SVM theoretical foundation.

[R4] V. N. Vapnik,
    "The Nature of Statistical Learning Theory," Springer, 1995.
    **Why needed**: SVM theoretical basis for classical baselines section.

[R5] M. Cerezo, A. Arrasmith, R. Babbush, et al.,
    "Variational quantum algorithms,"
    *Nature Reviews Physics*, vol. 3, pp. 625–644, 2021.
    DOI: 10.1038/s42254-021-00348-9
    **Why needed**: Context on quantum circuit trainability and barren plateaus.

---

## CITATION ERROR IN PROJECT DOCUMENTATION
The project documentation cites "Roy & Cover (2007)" for effective rank.
The correct citation for this measure is Roy & Vetterli (2007) as listed in [5].
Thomas Cover is a different author known for "Elements of Information Theory."
Claude should use Roy & Vetterli (2007) in the paper.
