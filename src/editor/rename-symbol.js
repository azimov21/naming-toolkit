const languages = new Set(['javascript', 'javascriptreact', 'typescript', 'typescriptreact']);
const previewScheme = 'case-converter-rename';
const identifier = /^#?[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u;
const reserved = new Set('await break case catch class const continue debugger default delete do else enum export extends false finally for function if implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof var void while with yield'.split(' '));

function nameChoices(original, styles) {
    if (!identifier.test(original)) return [];
    const [, prefix, body, suffix] = /^(#?[$_]*)(.*?)([$_]*)$/u.exec(original);
    if (!body) return [];

    return styles.flatMap(style => {
        const name = prefix + style.convert(body) + suffix;
        if (name === original || !identifier.test(name) || reserved.has(name)) return [];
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

function registerRename(vscode, context, styles) {
    const previews = new Map();
    let nextPreview = 0;
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider(previewScheme, {
        provideTextDocumentContent: uri => previews.get(uri.toString())
    }));

    async function review(files, title) {
        const previewUris = [];
        try {
            for (const file of files) {
                file.diff = [file.before, file.after].map(text => {
                    const uri = file.document.uri.with({ scheme: previewScheme, query: String(nextPreview++) });
                    previews.set(uri.toString(), text);
                    previewUris.push(uri);
                    return uri;
                });
            }
            const openDiff = file => vscode.commands.executeCommand('vscode.diff', ...file.diff, `${file.label} · ${title}`);
            await openDiff(files[0]);

            const apply = { label: 'Apply Rename', description: `${files.length} affected file(s)` };
            const items = [apply, ...files.map(file => ({ label: file.label, description: 'Open diff', file }))];
            for (;;) {
                const choice = await vscode.window.showQuickPick(items, {
                    title,
                    placeHolder: 'Review file diffs, then apply the rename. Escape cancels.',
                    ignoreFocusOut: true
                });
                if (!choice || choice === apply) return choice === apply;
                await openDiff(choice.file);
            }
        } finally {
            for (const uri of previewUris) previews.delete(uri.toString());
        }
    }

    async function rename() {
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
        const choices = nameChoices(original, styles);
        if (!choices.length) {
            window.showInformationMessage('No valid alternative case styles for this symbol.');
            return;
        }
        const choice = await window.showQuickPick(choices, { placeHolder: `Choose a style for ${original}` });
        if (!choice) return;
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
            files.push({ document: target, version: target.version, label: workspace.asRelativePath(uri), before, after });
            approved.set(uri, edits);
        }
        if (!files.length || !await review(files, `${original} → ${choice.name}`)) return;
        if (files.some(file => file.document.isClosed || file.document.version !== file.version)) {
            throw new Error('An affected file changed after the preview. Run the rename again.');
        }
        if (!await workspace.applyEdit(approved)) throw new Error('VS Code could not apply the rename.');
    }

    context.subscriptions.push(vscode.commands.registerCommand('case-converter.renameSymbol', async () => {
        try {
            await rename();
        } catch (error) {
            vscode.window.showErrorMessage(`Case Converter: ${error.message}`);
        }
    }));
}

module.exports = { registerRename, nameChoices, previewText };
