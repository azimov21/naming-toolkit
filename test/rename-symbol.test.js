const assert = require('node:assert/strict');
const { test } = require('node:test');
const { toCamelCase, toPascalCase, toConstantCase } = require('../src/core/case-conversion');
const { registerRename, nameChoices, previewText } = require('../src/editor/rename-symbol');
const { createDiffPreview } = require('../src/editor/diff-preview');

const styles = [
    { label: 'camelCase', convert: toCamelCase },
    { label: 'PascalCase', convert: toPascalCase },
    { label: 'CONSTANT_CASE', convert: toConstantCase }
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
    assert.deepEqual(nameChoices('#_fetch_user$', styles).map(choice => choice.name), ['#_fetchUser$', '#_FetchUser$', '#_FETCH_USER$']);
    assert.deepEqual(nameChoices('a-b.js', styles), []);
    assert.deepEqual(nameChoices('Class', styles).map(choice => choice.name), ['CLASS']);
});

test('preview applies out-of-order edits and rejects competing ranges', () => {
    const source = document('/file.ts', 'first second');
    assert.equal(previewText(source, [replacement(6, 12, 'B'), replacement(0, 5, 'AA')]), 'AA B');
    assert.throws(() => previewText(source, [replacement(0, 5, 'A'), replacement(4, 8, 'B')]), /overlapping/);
    assert.throws(() => previewText(source, [replacement(0, 99, 'A')]), /invalid range/);
});

function setup(review, { preferred = 'camelCase', original = 'user_id', expected = 'userId' } = {}) {
    const declaration = document('/api.ts', `let ${original} = 1;`);
    const usage = document('/main.ts', `consume(${original});`);
    const edits = new Map([
        [declaration.uri, [replacement(4, 4 + original.length, expected)]],
        [usage.uri, [replacement(8, 8 + original.length, expected)]]
    ]);
    const applied = [];
    const shown = [];
    const errors = [];
    let provider;
    const messages = [];
    const requested = [];
    const registrations = new Map();
    let stylePicks = 0;
    const vscode = {
        WorkspaceEdit: Map,
        window: {
            activeTextEditor: { document: declaration, selections: [{}], selection: { active: 5 } },
            async showQuickPick(items, options) {
                if (options.title) return review(items, usage);
                stylePicks++;
                return items[0];
            },
            showInformationMessage: message => messages.push(message),
            showErrorMessage: message => errors.push(message)
        },
        workspace: {
            textDocuments: [declaration, usage],
            getConfiguration(section, uri) {
                assert.equal(section, 'naming-toolkit');
                assert.equal(uri, declaration.uri);
                return { get(key) { assert.equal(key, 'preferredRenameCase'); return preferred; } };
            },
            getWorkspaceFolder: () => ({}),
            asRelativePath: uri => uri.path,
            openTextDocument: async uri => uri === usage.uri ? usage : declaration,
            registerTextDocumentContentProvider: (_scheme, value) => { provider = value; },
            applyEdit: async edit => { applied.push(edit); return true; }
        },
        commands: {
            registerCommand: (id, handler) => { registrations.set(id, handler); },
            async executeCommand(id, ...args) {
                if (id === 'vscode.prepareRename') return { range: range(4, 4 + original.length) };
                if (id === 'vscode.executeDocumentRenameProvider') {
                    requested.push(args[2]);
                    assert.equal(args[2], expected);
                    return { entries: () => [...edits] };
                }
                assert.equal(id, 'vscode.diff');
                shown.push(args.slice(0, 2).map(uri => provider.provideTextDocumentContent(uri)));
            }
        }
    };
    const context = { subscriptions: [] };
    registerRename(vscode, context, styles, createDiffPreview(vscode, context));
    return {
        run: registrations.get('naming-toolkit.renameSymbol'),
        runPreferred: registrations.get('naming-toolkit.renameSymbolToPreferredCase'),
        shown, applied, errors, edits, messages, requested,
        stylePicks: () => stylePicks
    };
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

test('preferred rename skips the style picker and reviews the configured change', async () => {
    const result = setup(items => items[0], { preferred: 'PascalCase', expected: 'UserId' });
    await result.runPreferred();
    assert.equal(result.stylePicks(), 0);
    assert.deepEqual(result.requested, ['UserId']);
    assert.deepEqual(result.shown, [['let user_id = 1;', 'let UserId = 1;']]);
    assert.deepEqual(result.applied, [result.edits]);
    assert.deepEqual(result.errors, []);
});

test('cancelling preferred rename review keeps all files unchanged', async () => {
    const result = setup(() => undefined, { preferred: 'PascalCase', expected: 'UserId' });
    await result.runPreferred();
    assert.deepEqual(result.requested, ['UserId']);
    assert.deepEqual(result.applied, []);
});

test('preferred rename stops when the symbol already uses the configured style', async () => {
    const result = setup(items => items[0], { original: 'userId' });
    await result.runPreferred();
    assert.deepEqual(result.requested, []);
    assert.deepEqual(result.shown, []);
    assert.match(result.messages[0], /already in camelCase/);
});

test('an unsupported or invalid preferred spelling never reaches the provider', async () => {
    const unsupported = setup(items => items[0], { preferred: 'other' });
    const reservedName = setup(items => items[0], { original: 'Class' });
    await unsupported.runPreferred();
    await reservedName.runPreferred();
    assert.deepEqual(unsupported.requested, []);
    assert.deepEqual(reservedName.requested, []);
    assert.match(unsupported.errors[0], /supported Preferred Rename Case/);
    assert.match(reservedName.errors[0], /does not produce a valid name/);
});

test('preferred rename accepts CONSTANT_CASE', async () => {
    const result = setup(items => items[0], { preferred: 'CONSTANT_CASE', expected: 'USER_ID' });
    await result.runPreferred();
    assert.deepEqual(result.requested, ['USER_ID']);
    assert.deepEqual(result.applied, [result.edits]);
    assert.deepEqual(result.errors, []);
});
