function splitWords(text) {
    return text.split(/(?=[A-Z])|[\s_\-]+/).filter(Boolean);
}

function capitalize(word) {
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function toSnakeCase(text) {
    return splitWords(text).map(word => word.toLowerCase()).join('_');
}

function toCamelCase(text) {
    const [first = '', ...rest] = splitWords(text);
    return first.toLowerCase() + rest.map(capitalize).join('');
}

function toPascalCase(text) {
    return splitWords(text).map(capitalize).join('');
}

module.exports = { toSnakeCase, toCamelCase, toPascalCase };
