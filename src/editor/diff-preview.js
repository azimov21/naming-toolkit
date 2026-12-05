const scheme = 'case-converter-preview';

function createDiffPreview(vscode, context) {
    const previews = new Map();
    let nextPreview = 0;
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider(scheme, {
        provideTextDocumentContent: uri => previews.get(uri.toString())
    }));

    return async function review(files, title, applyLabel) {
        const previewUris = [];
        try {
            const items = files.map(file => {
                const diff = [file.before, file.after].map(text => {
                    const uri = file.uri.with({ scheme, query: String(nextPreview++) });
                    previews.set(uri.toString(), text);
                    previewUris.push(uri);
                    return uri;
                });
                return { label: file.label, description: 'Open diff', diff };
            });
            const openDiff = item => vscode.commands.executeCommand('vscode.diff', ...item.diff, `${item.label} · ${title}`);
            await openDiff(items[0]);

            const apply = { label: applyLabel };
            const options = items.length > 1 ? [apply, ...items] : [apply];
            for (;;) {
                const choice = await vscode.window.showQuickPick(options, {
                    title,
                    placeHolder: 'Review the diff, then apply. Escape cancels.',
                    ignoreFocusOut: true
                });
                if (!choice || choice === apply) return choice === apply;
                await openDiff(choice);
            }
        } finally {
            for (const uri of previewUris) previews.delete(uri.toString());
        }
    };
}

module.exports = { createDiffPreview };
