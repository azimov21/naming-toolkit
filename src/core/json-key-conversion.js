const { parseTree, findNodeAtOffset, getNodePath, printParseErrorCode } = require('jsonc-parser');

function planJsonKeyConversion(text, convert, allowComments = false, { cursorOffset, recursive = true } = {}) {
    const errors = [];
    const root = parseTree(text, errors, {
        disallowComments: !allowComments,
        allowTrailingComma: allowComments
    });
    if (errors.length) {
        const { error, offset } = errors[0];
        throw new Error(`Invalid JSON at character ${offset + 1}: ${printParseErrorCode(error)}.`);
    }
    if (!root || (root.type !== 'object' && root.type !== 'array')) {
        throw new Error('Select a complete JSON object or array.');
    }

    let target = root;
    if (cursorOffset !== undefined) {
        target = findNodeAtOffset(root, cursorOffset);
        while (target && target.type !== 'object') target = target.parent;
        if (!target) throw new Error('Place the cursor inside a JSON object.');
    }

    const edits = [];

    function visit(node) {
        if (node.type === 'array') {
            for (const child of node.children) visit(child);
        }
        if (node.type !== 'object') return;

        const convertedKeys = new Map();
        for (const property of node.children) {
            const [key, value] = property.children;
            const converted = convert(key.value) || key.value;
            if (convertedKeys.has(converted)) {
                const path = '$' + getNodePath(node).map(segment => `[${JSON.stringify(segment)}]`).join('');
                const first = JSON.stringify(convertedKeys.get(converted));
                const second = JSON.stringify(key.value);
                throw new Error(`Key conflict at ${path}: ${first} and ${second} both produce ${JSON.stringify(converted)}.`);
            }
            convertedKeys.set(converted, key.value);
            if (converted !== key.value) {
                edits.push({ offset: key.offset, length: key.length, content: JSON.stringify(converted) });
            }
            if (recursive) visit(value);
        }
    }

    visit(target);
    return edits;
}

module.exports = { planJsonKeyConversion };
