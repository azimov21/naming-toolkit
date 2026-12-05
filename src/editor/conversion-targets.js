function collectTargets(editor) {
    const { document, selections } = editor;
    const explicit = [];
    const inferred = [];

    for (const selection of selections) {
        const range = selection.isEmpty
            ? document.getWordRangeAtPosition(selection.active)
            : selection;
        if (!range || range.isEmpty) continue;

        const targets = selection.isEmpty ? inferred : explicit;
        targets.push({ range, start: document.offsetAt(range.start), end: document.offsetAt(range.end) });
    }

    const byPosition = (a, b) => a.start - b.start || a.end - b.end;
    explicit.sort(byPosition);
    inferred.sort(byPosition);

    const selected = [];
    for (const target of explicit) {
        const previous = selected[selected.length - 1];
        if (previous && byPosition(previous, target) === 0) continue;
        if (previous && target.start < previous.end) return undefined;
        selected.push(target);
    }

    const words = [];
    let selectionIndex = 0;
    for (const target of inferred) {
        while (selectionIndex < selected.length && selected[selectionIndex].end <= target.start) {
            selectionIndex++;
        }
        const selection = selected[selectionIndex];
        if (selection && selection.start < target.end) continue;

        const previous = words[words.length - 1];
        if (!previous || target.start >= previous.end) words.push(target);
    }

    return [...selected, ...words].sort(byPosition).map(({ range }) => range);
}

module.exports = { collectTargets };
