const assert = require('node:assert/strict');
const { test } = require('node:test');
const { toCamelCase, toPascalCase } = require('../src/core/case-conversion');
const { registerRename, nameChoices, previewText } = require('../src/editor/rename-symbol');
const { createDiffPreview } = require('../src/editor/diff-preview');

const styles = [
    { label: 'camelCase', convert: toCamelCase },
    { label: 'PascalCase', convert: toPascalCase }
];

const range = (start, end) => ({ start, end, isEqual: other => other.start === start && other.end === end });
const replacement = (start, end, newText) => ({ range: range(start, end), newText });

function document(path, text) {
    const uri = { path, toString: () => path, with: ({ query }) => ({ toString: () => `${path}?${query}` }) };
    return {
        uri, languageId: 'typescript', version: 1,
        getText: selection => selection ? text.slice(selection.start, selection.end) : text,
        offsetAt: offset => offset,
        validateRange: input => range(input.start, Math.min(input.end, text.length))
    };
}

test('preserves meaningful identifier affixes and filters invalid names', () => {
    assert.deepEqual(nameChoices('#_fetch_user$', styles).map(choice => choice.name), ['#_fetchUser$', '#_FetchUser$']);
    assert.deepEqual(nameChoices('a-b.js', styles), []);
    assert.deepEqual(nameChoices('Class', styles), []);
});

test('preview applies out-of-order edits and rejects competing ranges', () => {
    const source = document('/file.ts', 'first second');
    assert.equal(previewText(source, [replacement(6, 12, 'B'), replacement(0, 5, 'AA')]), 'AA B');
    assert.throws(() => previewText(source, [replacement(0, 5, 'A'), replacement(4, 8, 'B')]), /overlapping/);
    assert.throws(() => previewText(source, [replacement(0, 99, 'A')]), /invalid range/);
});

function setup(review) {
    const declaration = document('/api.ts', 'let user_id = 1;');
    const usage = document('/main.ts', 'consume(user_id);');
    const edits = new Map([
        [declaration.uri, [replacement(4, 11, 'userId')]],
        [usage.uri, [replacement(8, 15, 'userId')]]
    ]);
    const applied = [];
    const shown = [];
    const errors = [];
    let provider;
    let run;
    const vscode = {
        WorkspaceEdit: Map,
        window: {
            activeTextEditor: { document: declaration, selections: [{}], selection: { active: 5 } },
            showQuickPick: async (items, options) => options.title ? review(items, usage) : items[0],
            showErrorMessage: message => errors.push(message)
        },
        workspace: {
            textDocuments: [declaration, usage],
            getWorkspaceFolder: () => ({}),
            asRelativePath: uri => uri.path,
            openTextDocument: async uri => uri === usage.uri ? usage : declaration,
            registerTextDocumentContentProvider: (_scheme, value) => { provider = value; },
            applyEdit: async edit => { applied.push(edit); return true; }
        },
        commands: {
            registerCommand: (_id, handler) => { run = handler; },
            async executeCommand(id, ...args) {
                if (id === 'vscode.prepareRename') return { range: range(4, 11) };
                if (id === 'vscode.executeDocumentRenameProvider') {
                    assert.equal(args[2], 'userId');
                    return { entries: () => [...edits] };
                }
                assert.equal(id, 'vscode.diff');
                shown.push(args.slice(0, 2).map(uri => provider.provideTextDocumentContent(uri)));
            }
        }
    };
    const context = { subscriptions: [] };
    registerRename(vscode, context, styles, createDiffPreview(vscode, context));
    return { run, shown, applied, errors, edits };
}

test('previews both files before applying the provider edits together', async () => {
    let reviewedUsage = false;
    const result = setup(items => {
        if (reviewedUsage) return items[0];
        reviewedUsage = true;
        return items[2];
    });
    await result.run();
    assert.deepEqual(result.shown, [['let user_id = 1;', 'let userId = 1;'], ['consume(user_id);', 'consume(userId);']]);
    assert.deepEqual(result.applied, [result.edits]);
    assert.deepEqual(result.errors, []);
});

test('cancelling review leaves the workspace untouched', async () => {
    const result = setup(() => undefined);
    await result.run();
    assert.deepEqual(result.applied, []);
    assert.deepEqual(result.errors, []);
});

test('a change in any affected file invalidates the preview', async () => {
    const result = setup((items, usage) => { usage.version++; return items[0]; });
    await result.run();
    assert.deepEqual(result.applied, []);
    assert.match(result.errors[0], /changed after the preview/);
});
