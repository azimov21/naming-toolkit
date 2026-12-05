const { applyEdits } = require('jsonc-parser');
const { planJsonKeyConversion } = require('../core/json-key-conversion');

function registerJsonKeyConversion(vscode, context, styles, review) {
    const { window } = vscode;

    async function convert() {
        const editor = window.activeTextEditor;
        if (!editor || editor.selections.length !== 1) {
            window.showInformationMessage('Open a JSON file or select a single JSON block.');
            return;
        }

        const { document, selection } = editor;
        const isJsonFile = document.languageId === 'json' || document.languageId === 'jsonc';
        if (selection.isEmpty && !isJsonFile) {
            window.showInformationMessage('Select a JSON object or array, or open a JSON or JSONC file.');
            return;
        }

        const version = document.version;
        const before = document.getText();
        const start = selection.isEmpty ? 0 : document.offsetAt(selection.start);
        const end = selection.isEmpty ? before.length : document.offsetAt(selection.end);
        const label = vscode.workspace.asRelativePath(document.uri);
        const choice = await window.showQuickPick(styles, { placeHolder: 'Choose a style for JSON keys' });
        if (!choice) return;
        const ensureCurrent = () => {
            if (document.isClosed || document.version !== version) {
                throw new Error('The document changed. Run Convert JSON Keys again.');
            }
        };
        ensureCurrent();

        const edits = planJsonKeyConversion(before.slice(start, end), choice.convert, document.languageId === 'jsonc')
            .map(edit => ({ ...edit, offset: edit.offset + start }));
        if (!edits.length) {
            window.showInformationMessage(`The JSON keys are already in ${choice.label}.`);
            return;
        }

        const after = applyEdits(before, edits);
        if (!await review([{ uri: document.uri, label, before, after }], `JSON keys → ${choice.label}`, 'Apply Key Changes')) return;
        ensureCurrent();

        const workspaceEdit = new vscode.WorkspaceEdit();
        for (const { offset, length, content } of edits) {
            const range = new vscode.Range(document.positionAt(offset), document.positionAt(offset + length));
            workspaceEdit.replace(document.uri, range, content);
        }
        if (!await vscode.workspace.applyEdit(workspaceEdit)) throw new Error('VS Code could not apply the key changes.');
    }

    context.subscriptions.push(vscode.commands.registerCommand('case-converter.convertJsonKeys', async () => {
        try {
            await convert();
        } catch (error) {
            window.showErrorMessage(error.message);
        }
    }));
}

module.exports = { registerJsonKeyConversion };
