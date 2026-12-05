# Naming Toolkit roadmap

Naming Toolkit targets small, repeatable naming tasks in personal projects. The current workflows are converting selected text, changing a JS/TS symbol's case across files, and normalizing JSON or JSONC keys.

| Priority | Proposal | When it is worth doing |
| --- | --- | --- |
| Medium | **Add a separate preferred style for JSON keys.** Reuse the diff review for JSON conversion while letting a project's data keys follow their own convention. | A project regularly converts fixtures or payloads to the same style. |
| Medium | **Add `CONSTANT_CASE` and `kebab-case`.** Offer them in contexts where they are valid, such as constants, JSON keys, and text. | Existing projects contain environment keys or configuration names that are cumbersome to convert with the current styles. |
| Later | **Evaluate additional languages for symbol renames.** Check one provider at a time with fixtures for same-named symbols, imports, and invalid identifiers. | A project in that language needs semantic rename often enough to justify maintaining a tested integration. |

## How to choose the next feature

Use the extension on an actual file from a personal project and record the step that needed manual work. Repeatedly choosing the same style for JSON keys points to a workspace preference for that workflow. A useful feature should save a real step and leave its effects easy to inspect and undo.
