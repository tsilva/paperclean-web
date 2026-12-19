<p align="center">
  <img src="./logo.png" alt="PaperClean" width="300" />
  <br />
  <!-- repo-tagline:start -->
  <strong>🧹 Clean scans. Verified content 🧹</strong>
  <!-- repo-tagline:end -->
</p>

<p align="center">
  <a href="https://github.com/tsilva/paperclean-web/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/tsilva/paperclean-web/ci.yml?branch=main&amp;label=CI" alt="CI workflow status on main" /></a>
  <a href="https://github.com/tsilva/paperclean-web/actions/workflows/production-delivery.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/tsilva/paperclean-web/production-delivery.yml?branch=main&amp;label=Deploy" alt="Production delivery workflow status on main" /></a>
  <a href="https://github.com/tsilva/paperclean-web/blob/main/package.json"><img src="https://img.shields.io/badge/Node.js-%E2%89%A522-blue" alt="Node.js ≥22" /></a>
  <a href="https://github.com/tsilva/paperclean-web/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue" alt="MIT license" /></a>
</p>

PaperClean cleans up document photos and scans, then checks each page against the original. If a replacement fails verification, the result keeps the original page and you pay nothing for that page.

[![PaperClean scan preview](./public/opengraph-image.png)](https://paperclean.tsilva.eu)

## Try it

[Open PaperClean](https://paperclean.tsilva.eu) and select a PDF, JPEG or PNG of up to 100 MB and 100 pages. Check the maximum charge before processing. Only verified replacements are billed. Download the result and review any pages that kept the original.

Each account can run one job at a time. Page images go to the configured models for cleaning and verification. Only upload documents you can share with those services. Private uploads and results expire after seven days.

[Preview the workflow locally](docs/paperclean-web-guide.md#install) without credentials, uploads or charges. The [development guide](docs/paperclean-web-guide.md) covers processing, model routing and deployment.

## License

[MIT License](LICENSE).
