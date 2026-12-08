const vscode = require('vscode');
const { toSnakeCase, toCamelCase, toPascalCase, toConstantCase, toKebabCase } = require('./core/case-conversion');
const { convertEditorText } = require('./editor/convert-editor-text');
const { registerRename } = require('./editor/rename-symbol');
const { registerJsonKeyConversion } = require('./editor/convert-json-keys');
const { createDiffPreview } = require('./editor/diff-preview');

const styles = [
    { id: 'naming-toolkit.toSnakeCase', label: 'snake_case', convert: toSnakeCase },
    { id: 'naming-toolkit.toCamelCase', label: 'camelCase', convert: toCamelCase },
    { id: 'naming-toolkit.toPascalCase', label: 'PascalCase', convert: toPascalCase },
    { id: 'naming-toolkit.toConstantCase', label: 'CONSTANT_CASE', convert: toConstantCase },
    { id: 'naming-toolkit.toKebabCase', label: 'kebab-case', convert: toKebabCase, symbolRename: false }
];

function activate(context) {
    const review = createDiffPreview(vscode, context);
    registerRename(vscode, context, styles.filter(style => style.symbolRename !== false), review);
    registerJsonKeyConversion(vscode, context, styles, review);
    for (const style of styles) {
        const registration = vscode.commands.registerCommand(style.id, () => convertEditorText(vscode.window, [style]));
        context.subscriptions.push(registration);
    }

    context.subscriptions.push(
        vscode.commands.registerCommand('naming-toolkit.chooseStyle', () => convertEditorText(vscode.window, styles))
    );
}

module.exports = { activate };
