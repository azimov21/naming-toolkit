const languages = new Set(['javascript', 'javascriptreact', 'typescript', 'typescriptreact']);
const identifier = /^#?[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u;
const reserved = new Set('await break case catch class const continue debugger default delete do else enum export extends false finally for function if implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof var void while with yield'.split(' '));

function nameChoices(original, styles, includeUnchanged = false) {
    if (!identifier.test(original)) return [];
    const [, prefix, body, suffix] = /^(#?[$_]*)(.*?)([$_]*)$/u.exec(original);
    if (!body) return [];

    return styles.flatMap(style => {
        const name = prefix + style.convert(body) + suffix;
        if ((!includeUnchanged && name === original) || !identifier.test(name) || reserved.has(name)) return [];
        return [{ label: style.label, description: name, name }];
    });
}

function previewText(document, edits) {
    const text = document.getText();
    const changes = edits.map(({ range, newText }) => {
        if (!document.validateRange(range).isEqual(range)) throw new Error('The rename returned an invalid range.');
        return { start: document.offsetAt(range.start), end: document.offsetAt(range.end), newText };
    }).sort((a, b) => a.start - b.start || a.end - b.end);

    const parts = [];
    let offset = 0;
    for (const { start, end, newText } of changes) {
        if (start < offset) throw new Error('The rename returned overlapping edits.');
        parts.push(text.slice(offset, start), newText);
        offset = end;
    }
    parts.push(text.slice(offset));
    return parts.join('');
}

function registerRename(vscode, context, styles, review) {
    async function rename(usePreferredStyle) {
        const { window, workspace, commands } = vscode;
        const editor = window.activeTextEditor;
        if (!editor || !languages.has(editor.document.languageId) || !workspace.getWorkspaceFolder(editor.document.uri)) {
            window.showInformationMessage('Open a JavaScript or TypeScript file in a workspace to rename a symbol.');
            return;
        }
        if (editor.selections.length !== 1) {
            window.showInformationMessage('Place a single cursor on the symbol you want to rename.');
            return;
        }

        const { document } = editor;
        const version = document.version;
        const position = editor.selection.active;
        const prepared = await commands.executeCommand('vscode.prepareRename', document.uri, position);
        if (!prepared) throw new Error('The language service did not find a renameable symbol.');
        if (document.isClosed || document.version !== version) throw new Error('The source file changed. Run the rename again.');
        const range = prepared.range ?? prepared;
        const original = document.getText(range);
        const source = document.getText();
        const beforeName = source.charAt(document.offsetAt(range.start) - 1);
        const afterName = source.charAt(document.offsetAt(range.end));
        if (beforeName === afterName && /["'`]/.test(beforeName)) {
            throw new Error('Choose a code identifier outside quotes.');
        }
        let choice;
        if (usePreferredStyle) {
            const preferred = workspace.getConfiguration('naming-toolkit', document.uri).get('preferredRenameCase');
            const style = styles.find(candidate => candidate.label === preferred);
            if (!style) throw new Error('Choose a supported Preferred Rename Case in Naming Toolkit settings.');
            [choice] = nameChoices(original, [style], true);
            if (!choice) throw new Error(`The preferred style ${style.label} does not produce a valid name for this symbol.`);
            if (choice.name === original) {
                window.showInformationMessage(`The symbol is already in ${style.label}.`);
                return;
            }
        } else {
            const choices = nameChoices(original, styles);
            if (!choices.length) {
                window.showInformationMessage('No valid alternative case styles for this symbol.');
                return;
            }
            choice = await window.showQuickPick(choices, { placeHolder: `Choose a style for ${original}` });
            if (!choice) return;
        }
        if (document.isClosed || document.version !== version) throw new Error('The source file changed. Run the rename again.');

        const versions = new Map(workspace.textDocuments.map(doc => [doc.uri.toString(), doc.version]));
        const edit = await commands.executeCommand('vscode.executeDocumentRenameProvider', document.uri, position, choice.name);
        const entries = edit?.entries() ?? [];
        if (!entries.length) throw new Error('The language service did not return any text changes.');

        const files = [];
        const approved = new vscode.WorkspaceEdit();
        for (const [uri, edits] of entries) {
            if (!workspace.getWorkspaceFolder(uri)) throw new Error('The rename includes a file outside the workspace.');
            const target = await workspace.openTextDocument(uri);
            if (versions.has(uri.toString()) && versions.get(uri.toString()) !== target.version) {
                throw new Error('An affected file changed. Run the rename again.');
            }
            const before = target.getText();
            const after = previewText(target, edits);
            if (before === after) continue;
            files.push({ uri, document: target, version: target.version, label: workspace.asRelativePath(uri), before, after });
            approved.set(uri, edits);
        }
        if (!files.length || !await review(files, `${original} → ${choice.name}`, 'Apply Rename')) return;
        if (files.some(file => file.document.isClosed || file.document.version !== file.version)) {
            throw new Error('An affected file changed after the preview. Run the rename again.');
        }
        if (!await workspace.applyEdit(approved)) throw new Error('VS Code could not apply the rename.');
    }

    for (const [command, usePreferredStyle] of [
        ['naming-toolkit.renameSymbol', false],
        ['naming-toolkit.renameSymbolToPreferredCase', true]
    ]) {
        context.subscriptions.push(vscode.commands.registerCommand(command, async () => {
            try {
                await rename(usePreferredStyle);
            } catch (error) {
                vscode.window.showErrorMessage(`Naming Toolkit: ${error.message}`);
            }
        }));
    }
}

module.exports = { registerRename, nameChoices, previewText };
