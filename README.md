# Mohd Saif Hussain · Portfolio

[Visit the portfolio](https://mohdsaifhussain.github.io/) · [Explore the projects](https://mohdsaifhussain.github.io/projects/) · [Read the live Audit](https://mohdsaifhussain.github.io/audit/)

I started with no coding experience. I used AI to build this portfolio and the projects in it. I chose what to build, tried each version, and decided what was ready to publish.

## How I worked with AI

**[Claude Code](https://github.com/claude)** wrote the first version under my direction. I wanted readers to be able to check a project claim for themselves, so each project links back to its source.

**[OpenAI Codex](https://github.com/codex)** helped me improve the mobile layout, optimize all five 3D animations for phones, and strengthen the release checks. For [version 2.0](https://github.com/MohdSaifHussain/mohdsaifhussain.github.io/releases/tag/v2.0.0), we also made the architecture diagrams interactive.

One detail I cared about was what comes back when you send a request. In [Switchyard](https://mohdsaifhussain.github.io/projects/#switchyard), a chat request gets its answer in the same exchange. A queued job gets an ID first. The client uses it to ask for the result later.

To see the difference, open **Connections**, select **Client**, then switch to **Full map**. The same arrows stay highlighted. You can check each path against the [source documentation](docs/ARCHITECTURE-MAPS.md).

## How I check a release

I review the preview first. After deployment, GitHub Actions measures the public site. [Audit](https://mohdsaifhussain.github.io/audit/#a1) shows when it ran, which targets the site met, and which it missed.

[Maintenance guide](docs/SOP.md) · [Release checks](docs/RELEASE.md) · [Design decisions](docs/DECISIONS.md)
