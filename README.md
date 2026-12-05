# Case Converter

Convert several identifiers or phrases at once to `snake_case`, `camelCase`, or `PascalCase` in desktop Visual Studio Code 1.60 or later.

## Install

If a `.vsix` is available on the [GitHub Releases page](https://github.com/azimov21/Case-Converter/releases), download it. You can also build one from this checkout.

```sh
npm install --global @vscode/vsce
npm run package
```

In VS Code, open the Command Palette, run **Extensions: Install from VSIX...**, and choose the downloaded or locally built file.

## Convert text

1. Select the text you want to convert or place a cursor on a word. Use multiple selections or cursors to convert several items at once.
2. Open the editor context menu or the Command Palette.
3. Run **Case Converter: Convert Case...** to preview the available styles for the first target in the document. Pick a style to apply it to every target.

To apply a style immediately, use **Convert to snake_case**, **Convert to camelCase**, or **Convert to PascalCase**.

| Selection | `snake_case` | `camelCase` | `PascalCase` |
| --- | --- | --- | --- |
| `user profile` | `user_profile` | `userProfile` | `UserProfile` |
| `test-variable` | `test_variable` | `testVariable` | `TestVariable` |
| `DatabaseConnection` | `database_connection` | `databaseConnection` | `DatabaseConnection` |
| `HTTPServer` | `http_server` | `httpServer` | `HttpServer` |
| `ИмяПользователя` | `имя_пользователя` | `имяПользователя` | `ИмяПользователя` |

Each selection is converted separately. At an empty cursor, VS Code identifies the word to convert. Cursors without a word are skipped, and an explicit selection takes precedence over an overlapping word inferred from a cursor. Undo reverts the entire batch in one step.

Whitespace, including line breaks, acts as a word separator within a selection. Initialisms stay together as words and follow the capitalization rules of the selected style. To rename a symbol and update references where your language supports it, use VS Code's **Rename Symbol** command.

## Development

Run `npm test` to check the conversion rules. See the [development guide](docs/development.md) for the architecture, local debugging, and feature proposals.

Created by [Denis Maslov](https://github.com/azimov21). Licensed under the [MIT License](LICENSE).
