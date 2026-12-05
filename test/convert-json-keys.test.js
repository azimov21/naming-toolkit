const assert = require('node:assert/strict');
const { test } = require('node:test');
const { toCamelCase } = require('../src/core/case-conversion');
const { registerJsonKeyConversion } = require('../src/editor/convert-json-keys');

function setup(text, selection, languageId, confirm, includeNested = false) {
    const document = { uri: 'example', languageId, version: 1, getText: () => text, offsetAt: n => n, positionAt: n => n };
    const previewed = [];
    const applied = [];
    const errors = [];
    const commands = new Map();
    const vscode = {
        window: {
            activeTextEditor: { document, selection, selections: [selection] },
            showQuickPick: async items => 'recursive' in items[0] && includeNested ? items[1] : items[0],
            showErrorMessage: message => errors.push(message)
        },
        workspace: {
            asRelativePath: uri => uri,
            applyEdit: async edit => { applied.push(edit.replacements); return true; }
        },
        commands: { registerCommand: (id, handler) => { commands.set(id, handler); } },
        Range: class { constructor(start, end) { Object.assign(this, { start, end }); } },
        WorkspaceEdit: class {
            replacements = [];
            replace(_uri, { start, end }, value) { this.replacements.push([start, end, value]); }
        }
    };
    const review = async files => { previewed.push(files[0].after); return confirm(document); };
    registerJsonKeyConversion(vscode, { subscriptions: [] }, [{ label: 'camelCase', convert: toCamelCase }], review);
    return { run: commands.get('naming-toolkit.convertJsonKeys'), runAtCursor: commands.get('naming-toolkit.convertJsonObjectAtCursor'), previewed, applied, errors };
}

test('converts just the selected JSON blob inside another language', async () => {
    const blob = '{"user_id":"snake_case"}';
    const result = setup(`A ${blob}\nB ${blob}`, { start: 2, end: 2 + blob.length, isEmpty: false }, 'markdown', () => true);
    await result.run();
    assert.deepEqual(result.previewed, [`A {"userId":"snake_case"}\nB ${blob}`]);
    assert.deepEqual(result.applied, [[[3, 12, '"userId"']]]);
});

test('leaves the document untouched if cancelled or changed', async () => {
    const selection = { isEmpty: true };
    const cancel = setup('{"user_id":1}', selection, 'json', () => false);
    const stale = setup('{"user_id":1}', selection, 'json', document => { document.version++; return true; });
    await cancel.run();
    await stale.run();
    assert.deepEqual(cancel.applied, []);
    assert.deepEqual(stale.applied, []);
    assert.match(stale.errors[0], /document changed/);
});

test('a conflict prevents both preview and edits', async () => {
    const result = setup('{"user_id":1,"userId":2}', { isEmpty: true }, 'json', () => true);
    await result.run();
    assert.deepEqual(result.previewed, []);
    assert.deepEqual(result.applied, []);
    assert.match(result.errors[0], /Key conflict at \$/);
});

test('converts only the nearest object, with nested conversion available', async () => {
    const source = '{"outer_items":[{"user_id":1,"nested_data":{"last_name":"Doe"}},{"user_id":2}]}';
    const selection = { isEmpty: true, active: source.indexOf('user_id') };
    const shallow = setup(source, selection, 'json', () => true);
    const deep = setup(source, selection, 'json', () => true, true);
    await shallow.runAtCursor();
    await deep.runAtCursor();
    assert.deepEqual(shallow.previewed, ['{"outer_items":[{"userId":1,"nestedData":{"last_name":"Doe"}},{"user_id":2}]}']);
    assert.deepEqual(deep.previewed, ['{"outer_items":[{"userId":1,"nestedData":{"lastName":"Doe"}},{"user_id":2}]}']);
    assert.equal(shallow.applied[0].length, 2);
    assert.equal(deep.applied[0].length, 3);
});

test('reports conflicts using the full path and leaves the document intact', async () => {
    const source = '{"outer_items":[{"user_id":1,"userId":2}]}';
    const result = setup(source, { isEmpty: true, active: source.indexOf('user_id') }, 'json', () => true);
    await result.runAtCursor();
    assert.match(result.errors[0], /\$\["outer_items"\]\[0\]/);
    assert.deepEqual(result.previewed, []);
    assert.deepEqual(result.applied, []);
});

test('does not convert a surrounding root array when the cursor is outside any object', async () => {
    const result = setup('[0, {"user_id":1}]', { isEmpty: true, active: 1 }, 'json', () => true);
    await result.runAtCursor();
    assert.match(result.errors[0], /inside a JSON object/);
    assert.deepEqual(result.applied, []);
});
