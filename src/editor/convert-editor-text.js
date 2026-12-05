const { collectTargets } = require('./conversion-targets');

function showStylePicker(window, styles, sample, targetCount) {
    const items = styles.map(style => {
        const result = style.convert(sample);
        const prefix = result.match(/^.{1,72}/su)?.[0] ?? '';
        const description = prefix.length < result.length ? `${prefix}…` : prefix || '(empty text)';
        return { label: style.label, description, style };
    });
    const targetLabel = targetCount === 1 ? '1 target' : `${targetCount} targets`;
    return window.showQuickPick(items, { placeHolder: `Choose a case style for ${targetLabel}` });
}

async function convertEditorText(window, styles) {
    const editor = window.activeTextEditor;
    if (!editor) {
        window.showErrorMessage('No active editor found!');
        return;
    }

    const ranges = collectTargets(editor);
    if (!ranges) {
        window.showWarningMessage('Case Converter cannot convert overlapping selections.');
        return;
    }
    if (ranges.length === 0) {
        window.showInformationMessage('Select text or place a cursor on a word to convert.');
        return;
    }

    let style = styles[0];
    if (styles.length > 1) {
        const version = editor.document.version;
        const sample = editor.document.getText(ranges[0]);
        const choice = await showStylePicker(window, styles, sample, ranges.length);
        if (!choice) return;
        if (window.activeTextEditor !== editor || editor.document.version !== version) {
            window.showWarningMessage('The editor changed. Run Case Converter again.');
            return;
        }
        style = choice.style;
    }

    const edits = [];
    for (const range of ranges) {
        const original = editor.document.getText(range);
        const replacement = style.convert(original);
        if (replacement !== original) edits.push({ range, replacement });
    }
    if (edits.length === 0) {
        window.showInformationMessage(`The target text is already in ${style.label}.`);
        return;
    }

    const applied = await editor.edit(builder => {
        for (const { range, replacement } of edits) builder.replace(range, replacement);
    });
    if (!applied) window.showErrorMessage('Case Converter could not apply the edits.');
}

module.exports = { convertEditorText };
