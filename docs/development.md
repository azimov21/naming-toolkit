# Developing Naming Toolkit

## Project layout

| Path | Responsibility |
| --- | --- |
| [`package.json`](../package.json) | Declares the VS Code commands, editor context menu, activation events, and entry point. |
| [`src/extension.js`](../src/extension.js) | Registers each command with its converter and adds the registrations to the extension's disposables. |
| [`src/editor/conversion-targets.js`](../src/editor/conversion-targets.js) | Resolves selections and words under cursors to distinct, non-overlapping ranges. |
| [`src/editor/convert-editor-text.js`](../src/editor/convert-editor-text.js) | Converts the target ranges, applies their replacements in one edit, and reports rejected edits. |
| [`src/editor/rename-symbol.js`](../src/editor/rename-symbol.js) | Requests JS/TS rename edits, builds per-file diffs, and applies the reviewed text edits. |
| [`src/editor/convert-json-keys.js`](../src/editor/convert-json-keys.js) | Resolves a document or selection, previews the changed keys, and applies them in one workspace edit. |
| [`src/editor/diff-preview.js`](../src/editor/diff-preview.js) | Shows read-only before-and-after snapshots and collects confirmation. |
| [`src/core/case-conversion.js`](../src/core/case-conversion.js) | Splits text into words and joins them in the requested style. The converter functions take and return strings and can run in Node.js. |
| [`src/core/json-key-conversion.js`](../src/core/json-key-conversion.js) | Parses JSON and JSONC with `jsonc-parser`, validates collisions per object, and plans edits to key tokens. |
| [`test/`](../test/) | Checks conversion rules, target resolution, and editor command flows with Node's built-in test runner. |

VS Code loads the extension when one of its commands is first invoked. Keep the explicit `onCommand` activation events while the manifest targets VS Code 1.60. Command contributions can trigger activation automatically starting in VS Code 1.74. [VS Code activation events](https://code.visualstudio.com/api/references/activation-events#oncommand)

Each command hands a conversion style to the editor handler. The handler gives explicit selections precedence over inferred words, skips results identical to their inputs, and checks whether `TextEditor.edit` applied the batch. Distinct overlapping explicit selections are rejected so a command cannot apply competing replacements. The VS Code API is provided by the extension host. [VS Code `TextEditor` API](https://code.visualstudio.com/api/references/vscode-api#TextEditor)

The style picker previews the first target in document order. It retains the original target ranges while the picker is open and checks the active editor and document version before applying the chosen style.

## Conversion rules

- Whitespace, underscores, and hyphens separate words. Empty segments are discarded.
- Unicode lowercase letters and decimal digits can end a word before an uppercase or titlecase letter. Digits otherwise stay attached to their word, as in `version2Id` → `version2_id`.
- A run of uppercase letters stays together until the next capitalized word, as in `HTTPServer` → `http_server`. Combining marks stay with their letters. Remaining punctuation stays within its segment.
- `snake_case` lowercases words and joins them with underscores. `CONSTANT_CASE` uppercases words and joins them with underscores. `kebab-case` lowercases words and joins them with hyphens. `camelCase` lowercases the first word and capitalizes subsequent words. `PascalCase` capitalizes every word. Capitalizing a word also lowercases its remaining characters.
- A selection made entirely of separators produces an empty replacement. Select the intended identifier or phrase before converting.

## Test and package

Use Node.js 24 to match CI. From the project root, run `npm ci` to install the versions recorded in the lockfile, then run `npm test`.

To smoke-test in VS Code, run this from the project root with the `code` command on your `PATH`.

```sh
code --new-window --extensionDevelopmentPath="."
```

In the Extension Development Host, type `UserProfile` and `AccountName` on separate lines. Select the first name and place a second cursor inside the other name. Run **Convert to snake_case** and check for `user_profile` and `account_name`. Undo once to restore both names. Try a cursor on a blank line and check that the command leaves the text intact.

Run `npm run package` to build `naming-toolkit-<version>.vsix` with the project’s pinned `@vscode/vsce`. The package includes `jsonc-parser` and the changelog. Tests, development tools, and developer documentation stay in the repository. [VS Code packaging guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

## CI and release artifacts

The [CI workflow](../.github/workflows/ci.yml) runs `npm ci`, `npm test`, and `npm run package` for pushes to `main` and pull requests targeting `main`. For a release, open the successful Actions run for the commit you plan to tag. Download `naming-toolkit-vsix` from **Artifacts**, extract the `.vsix`, and attach it to the GitHub release manually.

## Symbol rename checks

Open a JS or TS workspace with an exported `fetch_user_profile` function and a second file that imports and calls it. Place the cursor on the declaration, run **Rename Symbol to Case...**, choose `camelCase`, and inspect both file diffs. Cancel once and check that both files still contain the original spelling. Repeat and apply. Add a same-named local in an unrelated scope to verify that the rename keeps it intact.

For preferred-style renaming, set `naming-toolkit.preferredRenameCase` in the workspace. Run **Rename Symbol to Preferred Case** and verify that it goes directly to the diffs. Try another workspace or workspace folder with a different value and confirm the command uses the setting for the file being edited.

## JSON key conversion checks

Set `naming-toolkit.preferredJsonKeyCase` to `kebab-case` and give `naming-toolkit.preferredRenameCase` a different value. Run **Convert JSON Keys to Preferred Case** and verify that it opens the JSON diff directly with hyphenated keys. Cancel once and confirm that the document stays intact.

In a nested JSON document, place the cursor inside a child object and run **Convert JSON Object at Cursor...**. Verify that **This object only** leaves descendant keys intact and **Include nested objects** changes keys throughout the chosen subtree. Siblings and ancestors stay unchanged in both modes.

In a JSONC file, convert a nested object with a comment, a trailing comma, and a string value containing an underscore. Check that the diff changes only the keys. Try applying the change, undoing it, and cancelling a second preview. Run the command on an object containing `user_id` and `userId` and confirm that the conflict prevents changes.
