# Naming Toolkit roadmap

Naming Toolkit targets small, repeatable naming tasks in personal projects. The current workflows are converting selected text, changing a JS/TS symbol's case across files, and normalizing JSON or JSONC keys.

| Priority | Proposal | When it is worth doing |
| --- | --- | --- |
| Next | **Verify the 2.0.0 package in VS Code.** Install the VSIX in a clean profile, run all three workflows, and check cancellation, Undo, and custom shortcuts. Then attach the VSIX and the changelog to a GitHub release. | This verifies both the new extension identity and the editor integration before users switch. |
| High | **Add a preferred style per workspace.** Provide a shortcut-friendly command that uses the saved style and keeps diff review for symbol renames and JSON edits. | A personal project repeatedly uses the same style for one workflow. Start with one configurable workflow and reuse the preference where it fits. |
| Medium | **Limit JSON conversion to an object at the cursor.** Highlight which object would change and offer top-level or recursive conversion. Retain the existing per-object collision check. | Fixtures or API samples contain sections whose key spelling needs to stay as written. |
| Medium | **Add `CONSTANT_CASE` and `kebab-case`.** Offer them in contexts where they are valid, such as constants, JSON keys, and text. | Existing projects contain environment keys or configuration names that are cumbersome to convert with the current styles. |
| Later | **Evaluate additional languages for symbol renames.** Check one provider at a time with fixtures for same-named symbols, imports, and invalid identifiers. | A project in that language needs semantic rename often enough to justify maintaining a tested integration. |

## How to choose the next feature

Use the extension on an actual file from a personal project and record the step that needed manual work. Repeatedly choosing the same style points to a workspace preference. Repeatedly selecting JSON subtrees points to conversion at the cursor. A useful feature should save a real step and leave its effects easy to inspect and undo.
