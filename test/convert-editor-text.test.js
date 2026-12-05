const assert = require('node:assert/strict');
const { test } = require('node:test');
const { toSnakeCase, toCamelCase, toPascalCase } = require('../src/core/case-conversion');
const { convertEditorText } = require('../src/editor/convert-editor-text');

const styles = [
    { label: 'snake_case', convert: toSnakeCase },
    { label: 'camelCase', convert: toCamelCase },
    { label: 'PascalCase', convert: toPascalCase }
];

function setup(first = 'UserProfile', second = 'AccountName') {
    const selections = [
        { start: 0, end: first.length, isEmpty: false },
        { start: first.length + 1, end: first.length + 1 + second.length, isEmpty: false }
    ];
    const input = `${first}\n${second}`;
    const edits = [];
    const messages = [];
    const document = { version: 1, offsetAt: offset => offset, getText: range => input.slice(range.start, range.end) };
    const window = {
        activeTextEditor: {
            document,
            selections,
            async edit(apply) {
                const batch = [];
                apply({ replace: (range, value) => batch.push([range, value]) });
                edits.push(batch);
                return true;
            }
        },
        showWarningMessage: message => messages.push(message),
        showInformationMessage: message => messages.push(message)
    };
    return { window, document, selections, edits, messages };
}

test('previews the first target and applies the chosen style in one edit', async () => {
    const { window, selections, edits } = setup();
    window.showQuickPick = async (items, options) => {
        assert.deepEqual(items.map(item => item.description), ['user_profile', 'userProfile', 'UserProfile']);
        assert.match(options.placeHolder, /2 targets/);
        return items[1];
    };

    await convertEditorText(window, styles);

    assert.deepEqual(edits, [[[selections[0], 'userProfile'], [selections[1], 'accountName']]]);
});

test('cancelling the picker leaves the editor untouched', async () => {
    const { window, edits, messages } = setup();
    window.showQuickPick = async () => undefined;

    await convertEditorText(window, styles);

    assert.deepEqual(edits, []);
    assert.deepEqual(messages, []);
});

test('a document change while the picker is open invalidates the targets', async () => {
    const { window, document, edits, messages } = setup();
    window.showQuickPick = async items => {
        document.version++;
        return items[0];
    };

    await convertEditorText(window, styles);

    assert.deepEqual(edits, []);
    assert.match(messages[0], /editor changed/);
});

test('a direct command skips identical results', async () => {
    const { window, selections, edits } = setup('user_profile');

    await convertEditorText(window, [styles[0]]);

    assert.deepEqual(edits, [[[selections[1], 'account_name']]]);
});
