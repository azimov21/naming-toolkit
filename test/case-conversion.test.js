const assert = require('node:assert/strict');
const { test } = require('node:test');
const { toSnakeCase, toCamelCase, toPascalCase } = require('../src/core/case-conversion');

const examples = [
    ['hello world', ['hello_world', 'helloWorld', 'HelloWorld']],
    ['UserProfile', ['user_profile', 'userProfile', 'UserProfile']],
    ['  Hello-World_Test\tID  ', ['hello_world_test_i_d', 'helloWorldTestID', 'HelloWorldTestID']],
    ['HTTPServer', ['h_t_t_p_server', 'hTTPServer', 'HTTPServer']],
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
