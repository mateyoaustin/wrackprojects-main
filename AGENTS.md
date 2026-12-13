# Website design skills

Whenever a task creates or redesigns a website, load all 17 skills listed below before implementation. Apply their relevant guidance during design, implementation, and final review.

## Load the global skills

Use `C:\Users\Administrator\.codex\skills` as the skills directory, regardless of the project's working directory.

1. For each `$skill-name` below, remove the leading `$` and read the complete file at `C:\Users\Administrator\.codex\skills\<skill-name>\SKILL.md`. For example, `$unslop` resolves to `C:\Users\Administrator\.codex\skills\unslop\SKILL.md`.
2. If the expected file is missing, search the global skills directory recursively for `SKILL.md` and match the `name` field in its YAML front matter to the requested skill name.
3. Resolve each skill's relative references, scripts, and assets from the folder containing its `SKILL.md`. Read supporting files when the skill calls for them.
4. If a skill cannot be found or read, report its name and the path checked. Do not silently skip it or claim it was applied.

## Required skills

- **Visual direction and design polish:** `$hallmark`, `$unslop`
- **21st.dev exploration, implementation, review, and workflows:** `$21st-ui-explore`, `$21st-ui-build`, `$21st-ui-review`, `$21st-cli-use`, `$21st-ai`, `$21st-registry`, `$21st-design-sync`
- **Hairline UI responsive, theme, interaction, motion, performance, and copy checks:** `$fix-mobile`, `$fix-dark-leaks`, `$fix-ui-lag`, `$fix-scroll`, `$fix-buttons`, `$kill-framer-motion`, `$fix-ai-tells`, `$fix-3g`

## Apply and verify

Read every listed skill. Apply the checks that fit the project, its stack, and the requested change. Before running an optional script or installing a dependency, read the relevant skill instructions and establish why the task needs it.

During final review, revisit the applicable checks against the finished website. Report any failed check, missing skill, or verification you could not perform.