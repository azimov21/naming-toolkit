const vscode = require('vscode');

async function convertSelection(convert, label) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('No active editor found!');
        return;
    }

    const selection = editor.selection;
    if (selection.isEmpty) {
        vscode.window.showErrorMessage('No text selected!');
        return;
    }

    const replacement = convert(editor.document.getText(selection));
    const applied = await editor.edit(edit => edit.replace(selection, replacement));
    if (!applied) {
        vscode.window.showErrorMessage('Case Converter could not apply the edit.');
        return;
    }

    vscode.window.showInformationMessage(`Converted to ${label} case!`);
}

module.exports = { convertSelection };
