const { applyEdits } = require('jsonc-parser');
const { planJsonKeyConversion } = require('../core/json-key-conversion');

function registerJsonKeyConversion(vscode, context, styles, review) {
    const { window } = vscode;

    async function convert({ atCursor = false, usePreferredStyle = false }) {
        const editor = window.activeTextEditor;
        if (!editor || editor.selections.length !== 1) {
            window.showInformationMessage('Open a JSON file or select a single JSON block.');
            return;
        }

        const { document, selection } = editor;
        const isJsonFile = document.languageId === 'json' || document.languageId === 'jsonc';
        if (atCursor && !isJsonFile) {
            window.showInformationMessage('Open a JSON or JSONC document and place the cursor inside an object.');
            return;
        }
        if (selection.isEmpty && !isJsonFile) {
            window.showInformationMessage('Select a JSON object or array, or open a JSON or JSONC file.');
            return;
        }

        const version = document.version;
        const before = document.getText();
        const wholeDocument = atCursor || selection.isEmpty;
        const start = wholeDocument ? 0 : document.offsetAt(selection.start);
        const end = wholeDocument ? before.length : document.offsetAt(selection.end);
        const cursorOffset = atCursor ? document.offsetAt(selection.active) : undefined;
        let recursive = true;
        if (atCursor) {
            const depth = await window.showQuickPick([
                { label: 'This object only', recursive: false },
                { label: 'Include nested objects', recursive: true }
            ], { placeHolder: 'Choose which keys to convert' });
            if (!depth) return;
            recursive = depth.recursive;
        }
        const label = vscode.workspace.asRelativePath(document.uri);
        let choice;
        if (usePreferredStyle) {
            const preferred = vscode.workspace.getConfiguration('naming-toolkit', document.uri).get('preferredJsonKeyCase');
            choice = styles.find(style => style.label === preferred);
            if (!choice) throw new Error('Choose a supported Preferred JSON Key Case in Naming Toolkit settings.');
        } else {
            choice = await window.showQuickPick(styles, { placeHolder: 'Choose a style for JSON keys' });
            if (!choice) return;
        }
        const ensureCurrent = () => {
            if (document.isClosed || document.version !== version) {
                throw new Error('The document changed. Run the conversion again.');
            }
        };
        ensureCurrent();

        const edits = planJsonKeyConversion(before.slice(start, end), choice.convert, document.languageId === 'jsonc', {
            cursorOffset, recursive
        })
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

    for (const [command, options] of [
        ['naming-toolkit.convertJsonKeys', {}],
        ['naming-toolkit.convertJsonObjectAtCursor', { atCursor: true }],
        ['naming-toolkit.convertJsonKeysToPreferredCase', { usePreferredStyle: true }]
    ]) {
        context.subscriptions.push(vscode.commands.registerCommand(command, async () => {
            try {
                await convert(options);
            } catch (error) {
                window.showErrorMessage(error.message);
            }
        }));
    }
}

module.exports = { registerJsonKeyConversion };
