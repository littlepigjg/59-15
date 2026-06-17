const http = require('http');

function makeRequest(path, data) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, body: JSON.parse(body) });
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function runTests() {
  console.log('=== API 集成测试 ===\n');

  console.log('测试 1: 分组捕获和反向引用');
  const r1 = await makeRequest('/api/generate', {
    model: {
      name: 'test',
      fields: [{ name: 'f1', type: 'string', rule: { format: 'custom', pattern: '(\\w{3})-\\d{2}-\\1' } }]
    },
    count: 3,
    seed: 999
  });
  console.log('  状态:', r1.status);
  console.log('  结果:', JSON.stringify(r1.body));
  const regex = /^(\w{3})-\d{2}-\1$/;
  const allMatch = r1.body.success && r1.body.data.data.every(d => regex.test(d.f1));
  console.log('  全部匹配正则:', allMatch ? '✓' : '✗');

  console.log('\n测试 2: 旧简化格式向后兼容');
  const r2 = await makeRequest('/api/generate', {
    model: {
      name: 'test',
      fields: [{ name: 'orderId', type: 'string', rule: { pattern: 'ORD{8}d', prefix: '' } }]
    },
    count: 3,
    seed: 123
  });
  console.log('  状态:', r2.status);
  console.log('  结果:', JSON.stringify(r2.body));
  const regex2 = /^ORD\d{8}$/;
  const allMatch2 = r2.body.success && r2.body.data.data.every(d => regex2.test(d.orderId));
  console.log('  全部匹配正则:', allMatch2 ? '✓' : '✗');

  console.log('\n测试 3: 不支持特性 - 正向先行断言');
  const r3 = await makeRequest('/api/generate', {
    model: {
      name: 'test',
      fields: [{ name: 'f1', type: 'string', rule: { format: 'custom', pattern: 'a(?=b)' } }]
    },
    count: 1
  });
  console.log('  状态:', r3.status);
  console.log('  结果:', JSON.stringify(r3.body));
  const hasError = !r3.body.success && r3.body.error && r3.body.error.includes('暂不支持');
  console.log('  正确提示不支持特性:', hasError ? '✓' : '✗');
  if (r3.body.error) console.log('  错误信息:', r3.body.error);

  console.log('\n测试 4: 不支持特性 - 后行断言');
  const r4 = await makeRequest('/api/parse', {
    model: {
      name: 'test',
      fields: [{ name: 'f1', type: 'string', rule: { format: 'custom', pattern: '(?<=a)b' } }]
    }
  });
  console.log('  状态:', r4.status);
  console.log('  结果:', JSON.stringify(r4.body));
  const hasError4 = !r4.body.success && r4.body.error && r4.body.error.includes('暂不支持');
  console.log('  解析阶段正确提示不支持特性:', hasError4 ? '✓' : '✗');
  if (r4.body.error) console.log('  错误信息:', r4.body.error);

  console.log('\n测试 5: 或运算和分组');
  const r5 = await makeRequest('/api/generate', {
    model: {
      name: 'test',
      fields: [{ name: 'f1', type: 'string', rule: { format: 'custom', pattern: '(cat|dog|bird)_[A-Z]{2}' } }]
    },
    count: 5,
    seed: 777
  });
  console.log('  状态:', r5.status);
  console.log('  结果:', JSON.stringify(r5.body));
  const regex5 = /^(cat|dog|bird)_[A-Z]{2}$/;
  const allMatch5 = r5.body.success && r5.body.data.data.every(d => regex5.test(d.f1));
  console.log('  全部匹配正则:', allMatch5 ? '✓' : '✗');

  console.log('\n=== 集成测试完成 ===');
}

runTests().catch(console.error);
