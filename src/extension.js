const vscode = require('vscode');
const { toSnakeCase, toCamelCase, toPascalCase } = require('./core/case-conversion');
const { convertSelection } = require('./editor/convert-selection');

const commands = [
    ['case-converter.toSnakeCase', 'snake', toSnakeCase],
    ['case-converter.toCamelCase', 'camel', toCamelCase],
    ['case-converter.toPascalCase', 'pascal', toPascalCase]
];

function activate(context) {
    for (const [command, label, convert] of commands) {
        const registration = vscode.commands.registerCommand(command, () => {
            return convertSelection(convert, label);
        });
        context.subscriptions.push(registration);
    }
}

module.exports = { activate };
