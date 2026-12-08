# Naming Toolkit

Convert selected text and JSON keys between five case styles, and rename JavaScript and TypeScript symbols across files. Naming Toolkit runs in desktop Visual Studio Code 1.60 or later.

## Install

If a `.vsix` is available on the [GitHub Releases page](https://github.com/azimov21/naming-toolkit/releases), download it. You can also build one from this checkout.

```sh
npm ci
npm run package
```

In VS Code, open the Command Palette, run **Extensions: Install from VSIX...**, and choose the downloaded or locally built file.

### Upgrade from Case Converter

Naming Toolkit has the extension ID `azimov21.naming-toolkit`. If the older `azimov21.case-converter` extension is installed, disable or uninstall it to avoid duplicate commands. For custom shortcuts in `keybindings.json`, change the prefix from `case-converter.` to `naming-toolkit.`. The rest of each command ID stays the same.

## Convert text

1. Select the text you want to convert or place a cursor on a word. Use multiple selections or cursors to convert several items at once.
2. Open the editor context menu or the Command Palette.
3. Run **Naming Toolkit: Convert Case...** to preview the available styles for the first target in the document. Pick a style to apply it to every target.

To apply a style immediately, use **Convert to snake_case**, **Convert to camelCase**, **Convert to PascalCase**, **Convert to CONSTANT_CASE**, or **Convert to kebab-case**.

| Selection | `snake_case` | `camelCase` | `PascalCase` |
| --- | --- | --- | --- |
| `user profile` | `user_profile` | `userProfile` | `UserProfile` |
| `test-variable` | `test_variable` | `testVariable` | `TestVariable` |
| `DatabaseConnection` | `database_connection` | `databaseConnection` | `DatabaseConnection` |
| `HTTPServer` | `http_server` | `httpServer` | `HttpServer` |
| `ИмяПользователя` | `имя_пользователя` | `имяПользователя` | `ИмяПользователя` |

The same input, `HTTPServer`, becomes `HTTP_SERVER` in `CONSTANT_CASE` and `http-server` in `kebab-case`.

Each selection is converted separately. At an empty cursor, VS Code identifies the word to convert. Cursors without a word are skipped, and an explicit selection takes precedence over an overlapping word inferred from a cursor. Undo reverts the entire batch in one step.

Whitespace, including line breaks, acts as a word separator within a selection. Initialisms stay together as words and follow the capitalization rules of the selected style.

## Rename a JavaScript or TypeScript symbol

1. Open a workspace and place one cursor on a code identifier in a JS, JSX, TS, or TSX file.
2. Run **Naming Toolkit: Rename Symbol to Case...** and choose the new spelling.
3. Review the first file's diff. Select another affected file to open its diff, then choose **Apply Rename**. Press Escape to cancel.

Symbol renames support `snake_case`, `camelCase`, `PascalCase`, and `CONSTANT_CASE`. Hyphens in `kebab-case` are invalid in JavaScript and TypeScript identifiers.

The language service identifies references, including imports and calls in other files. The preview covers workspace text edits. If an affected document changes during review, run the command again for a fresh preview.

If a project uses the same style for most renames, set **Naming Toolkit: Preferred Rename Case** in Workspace Settings or add it to `.vscode/settings.json`. The default is `camelCase`.

```json
{
  "naming-toolkit.preferredRenameCase": "snake_case"
}
```

Run **Naming Toolkit: Rename Symbol to Preferred Case** to go straight to the diff. Confirm with **Apply Rename**, or press Escape to cancel. You can assign a keyboard shortcut to `naming-toolkit.renameSymbolToPreferredCase`.

## Convert JSON keys

1. Open a JSON or JSONC document, or select a complete JSON object or array in another file.
2. Run **Naming Toolkit: Convert JSON Keys...** and choose a style.
3. Review the diff, then choose **Apply Key Changes**. Press Escape to cancel.

All five styles are available for JSON keys. The command converts keys recursively, including objects inside arrays. It preserves values, whitespace, and key order, along with comments and trailing commas in JSONC files. For example, `{"user_id":42,"display_name":"demo_user"}` becomes `{"userId":42,"displayName":"demo_user"}`. If two keys within the same object would produce the same name, the command reports the path and leaves the document intact.

To convert a single object in a JSON or JSONC document, place the cursor inside it and run **Naming Toolkit: Convert JSON Object at Cursor...**. Choose **This object only** to update its immediate keys or **Include nested objects** to update keys throughout its subtree. The nearest enclosing object is the target, including an object inside an array. Review the diff before applying.

For repeated conversions, set `naming-toolkit.preferredJsonKeyCase` in Workspace Settings. **Naming Toolkit: Convert JSON Keys to Preferred Case** applies the configured style to the selection or the whole JSON/JSONC document and goes directly to diff review. The default is `camelCase`. This setting is independent of the preferred symbol rename style.

## Development

Run `npm ci` and `npm test`. See the [development guide](docs/development.md) for the architecture, debugging, and packaging.

See the [changelog](CHANGELOG.md) for changes and the [roadmap](docs/roadmap.md) for planned work.

Created by [Denis Maslov](https://github.com/azimov21). Licensed under the [MIT License](LICENSE).
