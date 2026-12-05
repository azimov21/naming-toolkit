# Developing Case Converter

## Project layout

| Path | Responsibility |
| --- | --- |
| [`package.json`](../package.json) | Declares the VS Code commands, editor context menu, activation events, and entry point. |
| [`src/extension.js`](../src/extension.js) | Registers each command with its converter and adds the registrations to the extension's disposables. |
| [`src/editor/conversion-targets.js`](../src/editor/conversion-targets.js) | Resolves selections and words under cursors to distinct, non-overlapping ranges. |
| [`src/editor/convert-editor-text.js`](../src/editor/convert-editor-text.js) | Converts the target ranges, applies their replacements in one edit, and reports rejected edits. |
| [`src/editor/rename-symbol.js`](../src/editor/rename-symbol.js) | Requests JS/TS rename edits, builds per-file diffs, and applies the reviewed text edits. |
| [`src/core/case-conversion.js`](../src/core/case-conversion.js) | Splits text into words and joins them in the requested style. The converter functions take and return strings and can run in Node.js. |
| [`test/`](../test/) | Checks conversion rules and target resolution with Node's built-in test runner. |

VS Code loads the extension when one of its commands is first invoked. Keep the explicit `onCommand` activation events while the manifest targets VS Code 1.60. Command contributions can trigger activation automatically starting in VS Code 1.74. [VS Code activation events](https://code.visualstudio.com/api/references/activation-events#oncommand)

Each command hands a conversion style to the editor handler. The handler gives explicit selections precedence over inferred words, skips results identical to their inputs, and checks whether `TextEditor.edit` applied the batch. Distinct overlapping explicit selections are rejected so a command cannot apply competing replacements. The VS Code API is provided by the extension host. [VS Code `TextEditor` API](https://code.visualstudio.com/api/references/vscode-api#TextEditor)

The style picker previews the first target in document order. It retains the original target ranges while the picker is open and checks the active editor and document version before applying the chosen style.

## Conversion rules

- Whitespace, underscores, and hyphens separate words. Empty segments are discarded.
- Unicode lowercase letters and decimal digits can end a word before an uppercase or titlecase letter. Digits otherwise stay attached to their word, as in `version2Id` → `version2_id`.
- A run of uppercase letters stays together until the next capitalized word, as in `HTTPServer` → `http_server`. Combining marks stay with their letters. Remaining punctuation stays within its segment.
- `snake_case` lowercases the words and joins them with underscores. `camelCase` lowercases the first word and capitalizes subsequent words. `PascalCase` capitalizes every word. Capitalizing a word also lowercases its remaining characters.
- A selection made entirely of separators produces an empty replacement. Select the intended identifier or phrase before converting.

## Test and package

Use Node.js 22 or later for local tooling. From the project root, run `npm test`. No dependency installation is needed for the tests.

To smoke-test in VS Code, run this from the project root with the `code` command on your `PATH`.

```sh
code --new-window --extensionDevelopmentPath="."
```

In the Extension Development Host, type `UserProfile` and `AccountName` on separate lines. Select the first name and place a second cursor inside the other name. Run **Convert to snake_case** and check for `user_profile` and `account_name`. Undo once to restore both names. Try a cursor on a blank line and check that the command leaves the text intact.

For distribution, install Microsoft's `@vscode/vsce` with `npm install --global @vscode/vsce` and run `npm run package`. The command derives the `.vsix` filename from the name and version in `package.json`. The packaging rules exclude tests and developer documentation. [VS Code packaging guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

## Symbol rename checks

Open a JS or TS workspace with an exported `fetch_user_profile` function and a second file that imports and calls it. Place the cursor on the declaration, run **Rename Symbol to Case...**, choose `camelCase`, and inspect both file diffs. Cancel once and check that both files still contain the original spelling. Repeat and apply. Add a same-named local in an unrelated scope to verify that the rename keeps it intact.

## Original project brief

The project began as a coursework extension by Denis Maslov (group M3101). The assignment called for three output styles, several input formats, the editor context menu and Command Palette, the official VS Code API, and support for VS Code 1.60 or later. It also specified responsive edits, editor stability, language-independent text conversion, and no external runtime dependencies. The [original Russian brief](archive/original-project-brief.ru.docx) is archived here for reference.
