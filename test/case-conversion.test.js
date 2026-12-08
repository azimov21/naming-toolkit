const assert = require('node:assert/strict');
const { test } = require('node:test');
const { toSnakeCase, toCamelCase, toPascalCase, toConstantCase, toKebabCase } = require('../src/core/case-conversion');

const examples = [
    ['hello world', ['hello_world', 'helloWorld', 'HelloWorld']],
    ['UserProfile', ['user_profile', 'userProfile', 'UserProfile']],
    ['  Hello-World_Test\tID  ', ['hello_world_test_id', 'helloWorldTestId', 'HelloWorldTestId']],
    ['HTTPServer', ['http_server', 'httpServer', 'HttpServer']],
    ['getURL2Value', ['get_url2_value', 'getUrl2Value', 'GetUrl2Value']],
    ['URL', ['url', 'url', 'Url']],
    ['version2Id', ['version2_id', 'version2Id', 'Version2Id']],
    ['ИмяПользователя', ['имя_пользователя', 'имяПользователя', 'ИмяПользователя']],
    ['e\u0301coleÉté', ['e\u0301cole_été', 'e\u0301coleÉté', 'E\u0301coleÉté']],
    ['\u{10428}Name', ['\u{10428}_name', '\u{10428}Name', '\u{10400}Name']],
    ['user.name', ['user.name', 'user.name', 'User.name']],
    ['hello\r\nworld', ['hello_world', 'helloWorld', 'HelloWorld']],
    ['', ['', '', '']],
    [' _-\t', ['', '', '']]
];

for (const [input, expected] of examples) {
    test(`converts ${JSON.stringify(input)} to each supported style`, () => {
        assert.deepEqual([toSnakeCase(input), toCamelCase(input), toPascalCase(input)], expected);
    });
}

test('converts initialisms, digits, mixed separators, and Unicode to the additional styles', () => {
    const input = '  HTTPServer2Id_имя-Пользователя  ';
    assert.equal(toConstantCase(input), 'HTTP_SERVER2_ID_ИМЯ_ПОЛЬЗОВАТЕЛЯ');
    assert.equal(toKebabCase(input), 'http-server2-id-имя-пользователя');
    assert.equal(toConstantCase('HTTP_SERVER2_ID'), 'HTTP_SERVER2_ID');
    assert.equal(toKebabCase('http-server2-id'), 'http-server2-id');
    assert.equal(toConstantCase(' _- '), '');
    assert.equal(toKebabCase(' _- '), '');
});
