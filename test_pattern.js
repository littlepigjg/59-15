const DataGenerator = require('./server/generator/DataGenerator');
const ModelParser = require('./server/models/ModelParser');
const RandomGenerator = require('./server/utils/random');

const rng = new RandomGenerator(12345);
const generator = new DataGenerator(12345);
const modelParser = new ModelParser();

let passed = 0;
let failed = 0;

function assert(condition, testName, detail = '') {
  if (condition) {
    passed++;
    console.log(`✓ ${testName}`);
  } else {
    failed++;
    console.log(`✗ ${testName}`);
    if (detail) console.log(`  ${detail}`);
  }
}

function testGenerate(pattern, description) {
  try {
    const result = generator.generateFromPattern(pattern, rng);
    const regex = new RegExp('^' + generator.convertLegacyPatternToStandard(pattern) + '$');
    const matches = regex.test(result);
    assert(matches, `${description}: "${pattern}" -> "${result}"`);
    return result;
  } catch (e) {
    assert(false, `${description}: "${pattern}"`, `错误: ${e.message}`);
    return null;
  }
}

function testError(pattern, expectedErrorSubstring, description) {
  try {
    generator.generateFromPattern(pattern, rng);
    assert(false, `${description}: "${pattern}"`, '应该抛出错误但没有');
  } catch (e) {
    const hasExpected = e.message.includes(expectedErrorSubstring);
    assert(hasExpected, `${description}: "${pattern}"`, hasExpected ? `正确提示: ${e.message}` : `期望包含"${expectedErrorSubstring}"，实际: ${e.message}`);
  }
}

function testModelParseError(pattern, expectedErrorSubstring, description) {
  try {
    modelParser.parse({
      name: 'test',
      fields: [
        { name: 'f1', type: 'string', rule: { format: 'custom', pattern } }
      ]
    });
    assert(false, `${description}: "${pattern}"`, '应该抛出错误但没有');
  } catch (e) {
    const hasExpected = e.message.includes(expectedErrorSubstring);
    assert(hasExpected, `${description}: "${pattern}"`, hasExpected ? `正确提示: ${e.message}` : `期望包含"${expectedErrorSubstring}"，实际: ${e.message}`);
  }
}

console.log('=== 测试 1: 旧简化格式（向后兼容） ===\n');
testGenerate('ORD{8}d', '订单号格式 - 8位数字');
testGenerate('EMP{4}d', '工号格式 - 4位数字');
testGenerate('USER-{4}d', '带连字符的用户ID');
testGenerate('{3}C{3}d', '3大写字母+3数字');
testGenerate('{2}c{2}C', '2小写+2大写');
testGenerate('{6}w', '6位小写字母数字');
testGenerate('{4}x', '4位十六进制小写');
testGenerate('{4}X', '4位十六进制大写');

console.log('\n=== 测试 2: 标准正则转义字符类 ===\n');
testGenerate('\\d{5}', '5位数字 - \\d');
testGenerate('\\w{8}', '8位单词字符 - \\w');
testGenerate('\\s', '空白字符 - \\s');
testGenerate('[a-z]{3}', '3位小写字母 - 字符范围');
testGenerate('[A-Z]{3}', '3位大写字母 - 字符范围');
testGenerate('[0-9a-f]{4}', '4位十六进制 - 多范围');
testGenerate('[abc123]', '字符集合');
testGenerate('[^0-9]', '非数字 - 取反字符类');

console.log('\n=== 测试 3: 量词 ===\n');
testGenerate('a*', '0或多个a - *');
testGenerate('a+', '1或多个a - +');
testGenerate('a?', '0或1个a - ?');
testGenerate('a{3}', '恰好3个a - {n}');
testGenerate('a{2,5}', '2到5个a - {n,m}');
testGenerate('\\d{1,}', '至少1个数字 - {n,}');

console.log('\n=== 测试 4: 分组捕获和反向引用 ===\n');
let result = testGenerate('(\\d{3})-\\1', '捕获组+反向引用');
if (result) {
  const parts = result.split('-');
  assert(parts[0] === parts[1], '反向引用内容匹配', `生成: ${result}`);
}
result = testGenerate('([A-Z]{2})-(\\d{3})-\\1-\\2', '多捕获组+多反向引用');
if (result) {
  const parts = result.split('-');
  assert(parts[0] === parts[2] && parts[1] === parts[3], '多反向引用内容匹配', `生成: ${result}`);
}
testGenerate('(?:abc){2}', '非捕获组 - (?:...)');

console.log('\n=== 测试 5: 或运算 ===\n');
testGenerate('cat|dog', '简单或运算');
testGenerate('(Mr|Ms|Mrs)\\. [A-Z][a-z]+', '分组+或运算');

console.log('\n=== 测试 6: 通配符 ===\n');
testGenerate('.{5}', '任意字符5个 - 点');

console.log('\n=== 测试 7: 锚点（应该忽略但不报错） ===\n');
testGenerate('^\\d{3}$', '带起止锚点的正则');

console.log('\n=== 测试 8: 不支持特性 - 应该给出明确错误 ===\n');
testError('a(?=b)', '正向先行断言 (?=...)', '正向先行断言检测');
testError('a(?!b)', '负向先行断言 (?!...)', '负向先行断言检测');
testError('(?<=a)b', '正向后行断言 (?<=...)', '正向后行断言检测');
testError('(?<!a)b', '负向后行断言 (?<!...)', '负向后行断言检测');
testError('(?<name>\\d{3})', '命名捕获组 (?<name>...)', '命名捕获组检测');

console.log('\n=== 测试 9: ModelParser 预校验 ===\n');
testModelParseError('a(?=b)', '暂不支持', 'ModelParser检测正向先行断言');
testModelParseError('(?<!a)b', '暂不支持', 'ModelParser检测负向后行断言');
try {
  modelParser.parse({
    name: 'test',
    fields: [
      { name: 'f1', type: 'string', rule: { format: 'custom', pattern: '\\d{4}' } }
    ]
  });
  assert(true, 'ModelParser接受合法标准正则');
} catch (e) {
  assert(false, 'ModelParser接受合法标准正则', e.message);
}

try {
  modelParser.parse({
    name: 'test',
    fields: [
      { name: 'f1', type: 'string', rule: { format: 'custom', pattern: 'USER-{4}d' } }
    ]
  });
  assert(true, 'ModelParser接受旧简化格式');
} catch (e) {
  assert(false, 'ModelParser接受旧简化格式', e.message);
}

console.log('\n=== 测试 10: 语法错误检测 ===\n');
testError('[abc', '缺少闭合', '不完整字符类');
testError('(abc', '缺少闭合', '不完整分组');
testError('{5}', '语法错误', '量词前无内容');

console.log('\n' + '='.repeat(60));
console.log(`测试完成：通过 ${passed}，失败 ${failed}`);
console.log('='.repeat(60));

process.exit(failed > 0 ? 1 : 0);
