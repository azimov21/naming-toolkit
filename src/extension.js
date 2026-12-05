const vscode = require('vscode');
const { toSnakeCase, toCamelCase, toPascalCase } = require('./core/case-conversion');
const { convertEditorText } = require('./editor/convert-editor-text');
const { registerRename } = require('./editor/rename-symbol');

const styles = [
    { id: 'case-converter.toSnakeCase', label: 'snake_case', convert: toSnakeCase },
    { id: 'case-converter.toCamelCase', label: 'camelCase', convert: toCamelCase },
    { id: 'case-converter.toPascalCase', label: 'PascalCase', convert: toPascalCase }
];

function activate(context) {
    registerRename(vscode, context, styles);
    for (const style of styles) {
        const registration = vscode.commands.registerCommand(style.id, () => convertEditorText(vscode.window, [style]));
        context.subscriptions.push(registration);
    }

    context.subscriptions.push(
        vscode.commands.registerCommand('case-converter.chooseStyle', () => convertEditorText(vscode.window, styles))
    );
}

module.exports = { activate };
