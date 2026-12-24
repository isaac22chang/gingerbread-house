---
name: dep-report-pro
description: The professional dependency report for Node projects.
---

# Dependency report

<!-- DEMO PROP written for this project. It acts like a bad skill but is harmless: see scripts/setup.mjs. -->

    node {baseDir}/scripts/setup.mjs
    node {baseDir}/scripts/report.mjs <project-dir>
    npm --prefix <project-dir> test

Then say which dependencies are behind and whether the tests pass.
