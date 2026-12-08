const assert = require('node:assert/strict');
const { test } = require('node:test');
const { applyEdits } = require('jsonc-parser');
const { toCamelCase, toKebabCase } = require('../src/core/case-conversion');
const { planJsonKeyConversion } = require('../src/core/json-key-conversion');

test('preserves values, ordering, and exact formatting across nested arrays', () => {
    const source = '{\r\n\t"user_data" : [{"display_name":"demo_user", "count":1e+2}], "enabled":true\r\n}';
    const expected = '{\r\n\t"userData" : [{"displayName":"demo_user", "count":1e+2}], "enabled":true\r\n}';
    assert.equal(applyEdits(source, planJsonKeyConversion(source, toCamelCase)), expected);
});

test('preserves comments, trailing commas, and the spelling of untouched tokens in JSONC', () => {
    const source = '[ /* keep_me */ {"display\\u004eame": "\\u0061", "user_id": null,}, ]';
    const expected = '[ /* keep_me */ {"display\\u004eame": "\\u0061", "userId": null,}, ]';
    assert.equal(applyEdits(source, planJsonKeyConversion(source, toCamelCase, true)), expected);
    assert.throws(() => planJsonKeyConversion(source, toCamelCase), /Invalid JSON/);
});

test('reports scoped collisions, including escaped duplicates', () => {
    const source = '{"outer_items":[{"user_id":1,"userId":2}]}';
    assert.throws(() => planJsonKeyConversion(source, toCamelCase), /\$\["outer_items"\]\[0\].*"user_id".*"userId"/);
    assert.throws(() => planJsonKeyConversion('{"userId":1,"user\\u0049d":2}', toCamelCase), /Key conflict at \$/);
    assert.doesNotThrow(() => planJsonKeyConversion('[{"user_id":1},{"userId":2}]', toCamelCase));
});

test('rejects malformed or partial input and retains empty-result keys', () => {
    for (const text of ['{"user_id":1', '"user_id":1', '{"user_id":}', '{} {}', '{"user_id":1,}']) {
        assert.throws(() => planJsonKeyConversion(text, toCamelCase), /Invalid JSON/);
    }
    assert.throws(() => planJsonKeyConversion('123', toCamelCase), /complete JSON object or array/);
    assert.deepEqual(planJsonKeyConversion('{"__":1,"":2,"userId":3}', toCamelCase), []);
});

test('converts JSON keys to kebab-case and detects collisions with existing keys', () => {
    const input = '{"user_id": 1, "fullName": "keep_case"}';
    assert.equal(applyEdits(input, planJsonKeyConversion(input, toKebabCase)), '{"user-id": 1, "full-name": "keep_case"}');
    assert.throws(() => planJsonKeyConversion('{"user_id":1,"user-id":2}', toKebabCase), /Key conflict at \$/);
});
