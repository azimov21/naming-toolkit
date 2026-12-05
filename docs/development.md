# Developing Case Converter

## Project layout

| Path | Responsibility |
| --- | --- |
| [`package.json`](../package.json) | Declares the VS Code commands, editor context menu, activation events, and entry point. |
| [`src/extension.js`](../src/extension.js) | Registers each command with its converter and adds the registrations to the extension's disposables. |
| [`src/editor/convert-selection.js`](../src/editor/convert-selection.js) | Reads the active editor's primary selection, applies its replacement, and reports the result. |
| [`src/core/case-conversion.js`](../src/core/case-conversion.js) | Splits text into words and joins them in the requested style. The converter functions take and return strings and can run in Node.js. |
| [`test/case-conversion.test.js`](../test/case-conversion.test.js) | Checks examples and boundary cases with Node's built-in test runner. |

VS Code loads the extension when one of its commands is first invoked. Keep the explicit `onCommand` activation events while the manifest targets VS Code 1.60. Command contributions can trigger activation automatically starting in VS Code 1.74. [VS Code activation events](https://code.visualstudio.com/api/references/activation-events#oncommand)

Each command hands a converter function to the editor handler. The handler applies one edit and checks the result returned by `TextEditor.edit` before reporting success. The conversion logic has no runtime dependencies outside JavaScript. The VS Code API is provided by the extension host.

## Conversion rules

- Whitespace, underscores, and hyphens separate words. Empty segments are discarded.
- Each uppercase ASCII letter can start a word. Remaining punctuation stays in the corresponding segment.
- `snake_case` lowercases the words and joins them with underscores. `camelCase` lowercases the first word and capitalizes subsequent words. `PascalCase` capitalizes every word. Capitalizing a word also lowercases its remaining characters.
- A selection made entirely of separators produces an empty replacement. Select the intended identifier or phrase before converting.

## Test and package

Use Node.js 22 or later for local tooling. From the project root, run `npm test`. No dependency installation is needed for the tests.

To smoke-test in VS Code, run this from the project root with the `code` command on your `PATH`.

```sh
code --new-window --extensionDevelopmentPath="."
```

In the Extension Development Host, open a text editor, select `UserProfile`, and run **Convert to snake_case** from the Command Palette. Check that the result is `user_profile`, then undo it. Repeat with the editor context menu. Invoke a command with an empty selection and check that the document remains unchanged.

For distribution, install Microsoft's `@vscode/vsce` with `npm install --global @vscode/vsce` and run `npm run package`. The command derives the `.vsix` filename from the name and version in `package.json`. The packaging rules exclude tests and developer documentation. [VS Code packaging guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

## Proposed improvements

1. **Convert all selections and identifiers under cursors.** Resolve one range per selection or caret, deduplicate identical ranges, and apply the replacements in one edit so a single Undo restores them. This is most useful when converting several JSON keys or payload fields to the conventions of a different codebase.
2. **Add a style picker with a preview and improve word splitting.** Show the result for the first selected item while the user chooses the style. Keep common initialisms together so `HTTPServer` can become `http_server`, and define boundaries for digits and Unicode letters before adding more styles.
3. **Explore a case-aware rename command.** Use VS Code's language-provided rename support to update references when a symbol is renamed. This workflow depends on the active language's rename provider.

## Original project brief

The project began as a coursework extension by Denis Maslov (group M3101). The assignment called for three output styles, several input formats, the editor context menu and Command Palette, the official VS Code API, and support for VS Code 1.60 or later. It also specified responsive edits, editor stability, language-independent text conversion, and no external runtime dependencies. The [original Russian brief](archive/original-project-brief.ru.docx) is archived here for reference.
