# Case Converter

Convert selected text to `snake_case`, `camelCase`, or `PascalCase` directly in desktop Visual Studio Code. The extension requires VS Code 1.60 or later.

## Install

If a `.vsix` is available on the [GitHub Releases page](https://github.com/azimov21/Case-Converter/releases), download it. You can also build one from this checkout.

```sh
npm install --global @vscode/vsce
npm run package
```

In VS Code, open the Command Palette, run **Extensions: Install from VSIX...**, and choose the downloaded or locally built file.

## Convert a selection

1. Select the text you want to convert.
2. Right-click the selection or open the Command Palette.
3. Run **Convert to snake_case**, **Convert to camelCase**, or **Convert to PascalCase**.

| Selection | `snake_case` | `camelCase` | `PascalCase` |
| --- | --- | --- | --- |
| `user profile` | `user_profile` | `userProfile` | `UserProfile` |
| `test-variable` | `test_variable` | `testVariable` | `TestVariable` |
| `DatabaseConnection` | `database_connection` | `databaseConnection` | `DatabaseConnection` |

The command replaces the primary selection in the active editor. Choose a single identifier or phrase. Whitespace, including line breaks, acts as a word separator, and consecutive uppercase ASCII letters split individually. For example, `HTTPServer` becomes `h_t_t_p_server` in `snake_case`. To rename a symbol and update references where your language supports it, use VS Code's **Rename Symbol** command.

## Development

Run `npm test` to check the conversion rules. See the [development guide](docs/development.md) for the architecture, local debugging, and feature proposals.

Created by [Denis Maslov](https://github.com/azimov21). Licensed under the [MIT License](LICENSE).
