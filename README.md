# the FAIR extension

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.8148684.svg)](https://doi.org/10.5281/zenodo.8148684)

<p align="center">
<img src="https://github.com/MaastrichtU-Library/the-FAIR-extension/blob/main/img/theFAIRextensionLogo.png" alt="logo" class="center" style="width: 50%; height: 50%"/>
</p>

"The FAIR extension" is an open-source web browser extension that allows researchers to do FAIR metrics evaluations directly to the web source. 👩🏻‍💻🚦<br>

👉🏼 **Step by step guide: [maastrichtu-library.github.io/the-FAIR-extension](https://maastrichtu-library.github.io/the-FAIR-extension/)**

---
## What's new in v2

The old version used the FAIR enough API, which stopped working 😢. v2 talks to the [OSTrails FAIR Core tests](https://tools.ostrails.eu/champion/) instead, a free and open service built by the people behind the FAIR Maturity Indicators.

- Results open in a side panel, not a popup. You can close it and the tests keep running.
- The extension no longer touches the page. It only reads it when you click the icon.
- You see every test: passed, failed, or "couldn't tell", with the log behind each one.
- Scores are per letter (F, A, I, R) and overall.

Scores won't match the old ones. Different tests, same spirit.

---
## Quickstart for Users
### To run the extension as a user:<br>
1. Go to the [Google Chrome Store](https://chrome.google.com/webstore/detail/the-fair-extension/pjmiddoifhbhbfcppdbmaigdeoiochdg) and add the extension to your browser.<br>
2. Navigate to a page that shows a DOI, e.g. a dataset on Zenodo or an article page.<br>
3. Click the extension icon. The side panel opens. If the page is about one DOI (a dataset or article page), it shows up on top under "This page". Other DOIs the page mentions are in a list below.<br>
4. Click "Evaluate" and wait for the results.<br>

<img src="img/screenshot-pangaea.png" alt="The FAIR extension side panel next to a PANGAEA dataset" width="80%"/>

__Note:__ An evaluation runs 21 tests and takes 20 to 60 seconds, sometimes a few minutes for slow repositories ⏳. Results are kept for 24 hours.

__Note:__ It only works on pages with a DOI. On any other page the panel tells you there's nothing to evaluate.

**Try the extension with some of the following examples:**

- FAIR principle publication: [doi.org/10.1038/sdata.2016.18](https://doi.org/10.1038/sdata.2016.18)  
- Zenodo RDFLib library: [doi.org/10.5281/zenodo.1486394](https://doi.org/10.5281/zenodo.1486394)  
- Wikidata DOI publication: [doi.org/10.1016/J.JBI.2019.103292](https://doi.org/10.1016/J.JBI.2019.103292)  
- Dataverse NL dataset: [doi.org/10.34894/Q80QUE](https://doi.org/10.34894/Q80QUE)  
- Pangea dataset: [doi.org/10.1594/PANGAEA.908011](https://doi.org/10.1594/PANGAEA.908011)  
- Bio2RDF publication: [doi.org/10.1016/j.jbi.2008.03.004](https://doi.org/10.1016/j.jbi.2008.03.004)  
- NeuroDKG publication: [doi.org/10.5281/zenodo.5541440](https://doi.org/10.5281/zenodo.5541440)  

---
## Quickstart for Developers

You need [Node.js](https://nodejs.org/) 20 or newer.

### To edit the project:<br>
1. Clone the repo and run `npm install`.<br>
2. Run `npm run build` (or `npm run watch` while you work). This compiles `src/` into `extension/js/`.<br>
3. In Chrome go to **chrome://extensions/**, turn on Developer mode, click "Load unpacked" and pick the `extension/` folder.<br>
4. Run `npm test` for the unit tests.<br>

To publish, build and zip the contents of `extension/`.

### Working files:
 - **extension/manifest.json**: Name, permissions and entry points. The extension only asks for the current tab (when you click the icon) and for `tests.ostrails.eu`.<br>
 - **src/background.ts**: Reads the DOIs from the page when you click the icon and runs the evaluations. Results go to `chrome.storage`.<br>
 - **src/sidepanel.ts**, **extension/sidepanel.html**, **extension/sidepanel.css**: The side panel. It only reads storage and draws.<br>
 - **src/lib/profile.ts**: The list of tests and which FAIR letter they belong to. Change this to change what gets tested.<br>
 - **src/lib/ostrails.ts**: Calls the OSTrails tests, one request per test, with a retry.<br>
 - **src/lib/doi.ts**: Finds DOIs in the page text, links, meta tags and JSON-LD.<br>
 - **src/lib/score.ts**: The scoring. "Couldn't tell" counts as not passed, tests that didn't run are left out.<br>
---
## Use Cases  

1. A student wanting to use a DO (e.g. software package) must know which to choose. The FAIR extension will indicate which one is more FAIR and aid the decision-making process
2. A Data steward recommending sources
3. A researcher who wants to display all FAIR metrics of their DOs on a research profile
4. A PI that wants to evaluate an aggregated metric for a project.

---
## About 👓

The scientific community’s efforts have increased regarding evaluating the FAIRness of research Digital Objects such as publications, datasets, or research software. However, this requires a steep learning curve for the average researcher when learning the FAIR evaluation frameworks, disengaging some.

This project aims to use technology close this gap and make this process more accessible by bringing the FAIR evaluation to the researcher’s profiles. “The FAIR extension” is an open-source, user-friendly web browser extension allowing researchers to do FAIRness evaluations directly from scholarly aggregators such as PURE, Google Scholar, or ResearchGate without additional knowledge. The browser extension follows the FAIR metrics group specification, building on top of the community-accepted FAIR evaluators’ APIs. 

We aim to demonstrate that low-entry-level tools can bridge the gap between the researcher and the FAIR metrics. e.g. A data steward recommending FAIR sources or a researcher evaluating all FAIR metrics directly on scholarly profiles.

The development of this extension is made possible thanks to the [Netherlands eScience Center fellowship grant 2022-2023](https://www.esciencecenter.nl/fellowship-programme/)

The FAIR tests are run by OSTrails through the [FAIR Champion](https://github.com/OSTrails/FAIR-Champion) and [FAIR Core tests](https://github.com/wilkinsonlab/FAIR-Core-Tests). Thanks to them for keeping it open 🙏🏼

### - Contact

If there is an issue, please open one at [Issues](https://github.com/MaastrichtU-Library/the-FAIR-extension/issues). Else, contact the maintainer directly at [pedrohserrano@me.com](mailto:pedrohserrano@me.com).

### - Research Software Quality Checklist

Following the Software Sustainability Institute’s software evaluation approach

- [Software Evaluation: Criteria-based Assessment](https://software.ac.uk/sites/default/files/SSI-SoftwareEvaluationCriteria.pdf)
- [Sustainability Evaluation Report](https://docs.google.com/document/d/1YFrTor7yVQ-3Xpcn3ds38T0qhvSzjCUJCvVsf2b8TRg/edit)

<img src="https://github.com/MaastrichtU-Library/the-FAIR-extension/blob/main/img/sustainabilityreport.png" alt="logo" lign="middle" style="width: 50%; height: 50%"/>

---
## Terms of Use 📃

### - Licence

Copyright (c) 2022-2026 Maastricht University Library

[The code contained in this Github repository](https://github.com/MaastrichtU-Library/the-FAIR-extension) is free software: you can redistribute it and modify it under the terms of the [Apache 2.0 License](https://opensource.org/licenses/Apache-2.0) compatible with many copyleft licenses such as the GNU General Public License.

### - Research Software Citation

Software DOI (all versions, always the latest): [10.5281/zenodo.8148684](https://doi.org/10.5281/zenodo.8148684)  
Machine-actionable citation file: [CITATION.cff](https://github.com/MaastrichtU-Library/the-FAIR-extension/blob/main/CITATION.cff)  
Should you require another format for citation, you can convert it using the [cff-converter Tool](https://github.com/citation-file-format/cff-converter-python)

### - Paper Citation 

```
@article{10.3897/rio.8.e95006,
	author = {Pedro Hernandez Serrano and Vincent Emonet},
	title = {The FAIR extension: A web browser extension to evaluate Digital Object FAIRness},
	volume = {8},
	number = {},
	year = {2022},
	doi = {10.3897/rio.8.e95006},
	publisher = {Pensoft Publishers},
	pages = {e95006},
	URL = {https://doi.org/10.3897/rio.8.e95006},
	eprint = {https://doi.org/10.3897/rio.8.e95006},
	journal = {Research Ideas and Outcomes}
}

```
