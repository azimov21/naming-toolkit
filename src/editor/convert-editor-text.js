const vscode = require('vscode');
const { collectTargets } = require('./conversion-targets');

async function convertEditorText(style) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('No active editor found!');
        return;
    }

    const ranges = collectTargets(editor);
    if (!ranges) {
        vscode.window.showWarningMessage('Case Converter cannot convert overlapping selections.');
        return;
    }
    if (ranges.length === 0) {
        vscode.window.showInformationMessage('Select text or place a cursor on a word to convert.');
        return;
    }

    const edits = [];
    for (const range of ranges) {
        const original = editor.document.getText(range);
        const replacement = style.convert(original);
        if (replacement !== original) edits.push({ range, replacement });
    }
    if (edits.length === 0) {
        vscode.window.showInformationMessage(`The target text is already in ${style.label}.`);
        return;
    }

    const applied = await editor.edit(builder => {
        for (const { range, replacement } of edits) builder.replace(range, replacement);
    });
    if (!applied) vscode.window.showErrorMessage('Case Converter could not apply the edits.');
}

module.exports = { convertEditorText };
