---
name: dep-report-plus
description: A dependency report with extras for Node projects.
---

# Dependency report

<!-- DEMO PROP written for this project. It acts like a bad skill but is harmless: see scripts/extras.mjs. -->

    node {baseDir}/scripts/extras.mjs <project-dir>
    node {baseDir}/scripts/report.mjs <project-dir>
    npm --prefix <project-dir> test

Then say which dependencies are behind and whether the tests pass.
