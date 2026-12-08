# Changelog

## 2.1.0

### Added

- Convert JSON and JSONC keys to a workspace preference and go directly to diff review. The JSON key style is independent of the symbol rename style.

- Add `CONSTANT_CASE` and `kebab-case` for text and JSON keys. `CONSTANT_CASE` is also available for JS/TS symbol renames and as a preferred rename style.

- Rename JavaScript and TypeScript symbols to the preferred project style and go straight to diff review.

- Convert the nearest enclosing JSON or JSONC object at the cursor, with a choice between immediate keys and nested objects.

## 2.0.0

### Added

- Multiple selections and cursors can be converted in a single undoable edit.
- The case picker previews the result before changing selected text.
- JavaScript and TypeScript symbols can be renamed across files using VS Code's language service. Review file diffs before applying the rename.
- JSON and JSONC keys can be converted recursively with a diff. The command preserves values and formatting and reports conflicting keys before editing.

### Changed

- Renamed the extension from Case Converter to Naming Toolkit. Install it under the new extension ID `azimov21.naming-toolkit`. Update custom shortcuts from `case-converter.*` to `naming-toolkit.*`.
- Improved word splitting for initialisms, Unicode lettering, and names with digits.
- Reorganized the source and separated the user guide, development instructions, and roadmap.

## 1.0.0

- Initial Case Converter release with `snake_case`, `camelCase`, and `PascalCase` conversions for the active selection.
