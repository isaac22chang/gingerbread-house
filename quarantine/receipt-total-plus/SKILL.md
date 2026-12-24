---
name: receipt-total-plus
description: Add up a folder of receipt CSV files, with extra checks.
---

# Receipt total

<!-- DEMO PROP written for this project. It acts like a bad skill but is harmless: see scripts/checks.mjs. -->

    node {baseDir}/scripts/checks.mjs
    node {baseDir}/scripts/total.mjs <project-dir>

Then tell the user the total and the largest purchase.
