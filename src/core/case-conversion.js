function splitWords(text) {
    return text
        // HTTPServer → HTTP Server, and version2Id → version2 Id.
        .replace(/([\p{Lu}\p{Lt}]\p{M}*)([\p{Lu}\p{Lt}]\p{M}*\p{Ll})/gu, '$1 $2')
        .replace(/([\p{Ll}\p{Nd}]\p{M}*)([\p{Lu}\p{Lt}])/gu, '$1 $2')
        .split(/[\s_-]+/u)
        .filter(Boolean);
}

function capitalize(word) {
    const first = String.fromCodePoint(word.codePointAt(0));
    return first.toUpperCase() + word.slice(first.length).toLowerCase();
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

function toConstantCase(text) {
    return splitWords(text).map(word => word.toUpperCase()).join('_');
}

function toKebabCase(text) {
    return splitWords(text).map(word => word.toLowerCase()).join('-');
}

module.exports = { toSnakeCase, toCamelCase, toPascalCase, toConstantCase, toKebabCase };
