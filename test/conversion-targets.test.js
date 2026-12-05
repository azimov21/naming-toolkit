const assert = require('node:assert/strict');
const { test } = require('node:test');
const { collectTargets } = require('../src/editor/conversion-targets');

function range(start, end) {
    return { start, end, active: end, isEmpty: start === end };
}

function editor(selections, words = []) {
    return {
        selections,
        document: {
            offsetAt: position => position,
            getWordRangeAtPosition: position => words.find(word => word.start <= position && position < word.end)
        }
    };
}

test('resolves mixed selections and cursors in document order', () => {
    const selection = range(14, 19);
    const word = range(2, 8);
    const input = editor([selection, range(4, 4), range(10, 10)], [word]);
    assert.deepEqual(collectTargets(input), [word, selection]);
});

test('deduplicates selections and cursors on the same word', () => {
    const selection = range(1, 4);
    const word = range(7, 14);
    const input = editor([selection, range(1, 4), range(8, 8), range(12, 12)], [word]);
    assert.deepEqual(collectTargets(input), [selection, word]);
});

test('prioritizes explicit selections over inferred words that overlap them', () => {
    const first = range(4, 6);
    const second = range(8, 10);
    const inferred = range(0, 10);
    const nearby = range(10, 13);
    const input = editor([range(1, 1), second, first, range(11, 11)], [inferred, nearby]);
    assert.deepEqual(collectTargets(input), [first, second, nearby]);
});

test('rejects overlapping explicit ranges but permits adjacent ones', () => {
    assert.equal(collectTargets(editor([range(0, 4), range(2, 6)])), undefined);
    const adjacent = [range(0, 4), range(4, 7)];
    assert.deepEqual(collectTargets(editor(adjacent)), adjacent);
});

test('finds no targets for cursors outside words', () => {
    assert.deepEqual(collectTargets(editor([range(2, 2), range(6, 6)])), []);
});
