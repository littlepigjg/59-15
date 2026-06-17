const RandomGenerator = require('../utils/random');
const DICTIONARIES = require('../data/dictionaries');

class DataGenerator {
  constructor(seed = null) {
    this.baseSeed = seed;
    this.random = new RandomGenerator(seed);
  }

  setSeed(seed) {
    this.baseSeed = seed;
    this.random.setSeed(seed);
  }

  getSeed() {
    return this.baseSeed;
  }

  generate(model, count = 10, options = {}) {
    if (!model || !model.fields) {
      throw new Error('无效的数据模型');
    }

    if (options.seed !== undefined) {
      this.setSeed(options.seed);
    }

    const results = [];
    for (let i = 0; i < count; i++) {
      results.push(this.generateOne(model, i));
    }

    return results;
  }

  generateOne(model, rowIndex = 0) {
    const rowRng = RandomGenerator.createRowGenerator(this.baseSeed, rowIndex);
    const result = {};

    model.fields.forEach(field => {
      if (field.nullable && rowRng.random() < field.nullProbability) {
        result[field.name] = null;
      } else {
        result[field.name] = this.generateField(field, rowRng);
      }
    });

    return result;
  }

  generateField(field, rng) {
    switch (field.type) {
      case 'string':
        return this.generateString(field.rule, rng);
      case 'number':
        return this.generateNumber(field.rule, rng);
      case 'boolean':
        return this.generateBoolean(field.rule, rng);
      case 'date':
        return this.generateDate(field.rule, rng);
      case 'enum':
        return this.generateEnum(field.rule, rng);
      default:
        return null;
    }
  }

  generateWithSkipLimit(model, skip, limit, options = {}) {
    if (!model || !model.fields) {
      throw new Error('无效的数据模型');
    }

    if (options.seed !== undefined) {
      this.setSeed(options.seed);
    }

    const total = options.total || skip + limit;
    const results = [];

    for (let i = skip; i < skip + limit && i < total; i++) {
      results.push(this.generateOne(model, i));
    }

    return {
      data: results,
      total: total,
      skip: skip,
      limit: limit,
      seed: this.baseSeed
    };
  }

  generateWithPagination(model, page = 1, pageSize = 20, options = {}) {
    const skip = (page - 1) * pageSize;
    const total = options.total || page * pageSize;

    return this.generateWithSkipLimit(model, skip, pageSize, {
      ...options,
      total: total
    });
  }

  generateString(rule, rng) {
    if (rule.options && rule.options.length > 0) {
      return rule.prefix + rng.randomChoice(rule.options) + rule.suffix;
    }

    if (rule.pattern) {
      return rule.prefix + this.generateFromPattern(rule.pattern, rng) + rule.suffix;
    }

    if (rule.format) {
      return rule.prefix + this.generateFormat(rule.format, rng) + rule.suffix;
    }

    return rule.prefix + this.generateRandomString(rule.minLength, rule.maxLength, rng) + rule.suffix;
  }

  generateFormat(format, rng) {
    switch (format) {
      case 'chineseName':
        return this.generateChineseName(rng);
      case 'englishName':
        return this.generateEnglishName(rng);
      case 'email':
        return this.generateEmail(rng);
      case 'phone':
        return this.generatePhone(rng);
      case 'idCard':
        return this.generateIdCard(rng);
      case 'address':
        return this.generateAddress(rng);
      case 'company':
        return this.generateCompany(rng);
      case 'title':
        return this.generateTitle(rng);
      case 'sentence':
        return this.generateSentence(rng);
      case 'paragraph':
        return this.generateParagraph(rng);
      case 'url':
        return this.generateUrl(rng);
      case 'ip':
        return this.generateIp(rng);
      case 'uuid':
        return this.generateUuid(rng);
      default:
        return this.generateRandomString(5, 15, rng);
    }
  }

  generateChineseName(rng) {
    return rng.randomChoice(DICTIONARIES.surnames) + rng.randomChoice(DICTIONARIES.names);
  }

  generateEnglishName(rng) {
    return rng.randomChoice(DICTIONARIES.englishFirst) + ' ' + rng.randomChoice(DICTIONARIES.englishLast);
  }

  generateEmail(rng) {
    const username = rng.randomChoice(DICTIONARIES.englishFirst).toLowerCase() + rng.randomInt(100, 9999);
    return username + '@' + rng.randomChoice(DICTIONARIES.emailDomains);
  }

  generatePhone(rng) {
    const prefix = rng.randomChoice(DICTIONARIES.phonePrefixes);
    let suffix = '';
    for (let i = 0; i < 8; i++) {
      suffix += rng.randomInt(0, 9);
    }
    return prefix + suffix;
  }

  generateIdCard(rng) {
    const areaCode = rng.randomChoice(DICTIONARIES.areaCodes);

    const year = rng.randomInt(1950, 2005);
    const month = String(rng.randomInt(1, 12)).padStart(2, '0');
    const day = String(rng.randomInt(1, 28)).padStart(2, '0');
    const birthday = `${year}${month}${day}`;

    let sequence = '';
    for (let i = 0; i < 3; i++) {
      sequence += rng.randomInt(0, 9);
    }

    const id17 = areaCode + birthday + sequence;

    const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
    const checkCodes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];
    let sum = 0;
    for (let i = 0; i < 17; i++) {
      sum += parseInt(id17[i]) * weights[i];
    }
    const checkCode = checkCodes[sum % 11];

    return id17 + checkCode;
  }

  generateAddress(rng) {
    return rng.randomChoice(DICTIONARIES.provinces) +
           rng.randomChoice(DICTIONARIES.cities) +
           rng.randomChoice(DICTIONARIES.districts) +
           rng.randomChoice(DICTIONARIES.streets) +
           rng.randomInt(1, 999) + '号';
  }

  generateCompany(rng) {
    const prefix = rng.randomChoice(DICTIONARIES.englishFirst);
    return prefix + rng.randomChoice(DICTIONARIES.companies) + rng.randomChoice(DICTIONARIES.companySuffix);
  }

  generateTitle(rng) {
    return rng.randomChoice(DICTIONARIES.titles);
  }

  generateSentence(rng) {
    return rng.randomChoice(DICTIONARIES.sentenceStart) +
           rng.randomChoice(DICTIONARIES.sentenceMiddle) +
           rng.randomChoice(DICTIONARIES.sentenceEnd) + '。';
  }

  generateParagraph(rng) {
    const sentenceCount = rng.randomInt(3, 8);
    let paragraph = '';
    for (let i = 0; i < sentenceCount; i++) {
      paragraph += this.generateSentence(rng);
    }
    return paragraph;
  }

  generateUrl(rng) {
    const protocol = rng.random() > 0.5 ? 'https://' : 'http://';
    const www = rng.random() > 0.5 ? 'www.' : '';
    const domain = rng.randomChoice(DICTIONARIES.urlDomains);
    const path = rng.randomChoice(DICTIONARIES.urlPaths);
    return protocol + www + domain + path;
  }

  generateIp(rng) {
    return `${rng.randomInt(1, 255)}.${rng.randomInt(0, 255)}.${rng.randomInt(0, 255)}.${rng.randomInt(1, 254)}`;
  }

  generateUuid(rng) {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = rng.randomInt(0, 15);
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  generateFromPattern(pattern, rng) {
    const standardPattern = this.convertLegacyPatternToStandard(pattern);
    const tokenizer = new PatternTokenizer(standardPattern);
    const tokens = tokenizer.tokenize();
    const parser = new PatternParser(tokens);
    const ast = parser.parse();
    const evaluator = new PatternEvaluator(rng);
    return evaluator.evaluate(ast);
  }

  convertLegacyPatternToStandard(pattern) {
    const legacyPlaceholderRegex = /\{(\d+(?:,\d*)?)\}([dcCwWsxX])/g;
    if (!legacyPlaceholderRegex.test(pattern)) {
      return pattern;
    }

    const legacyMap = {
      'd': '\\d',
      'c': '[a-z]',
      'C': '[A-Z]',
      'w': '[a-z0-9]',
      'W': '[a-zA-Z0-9]',
      's': ' ',
      'x': '[0-9a-f]',
      'X': '[0-9A-F]'
    };

    return pattern.replace(legacyPlaceholderRegex, (match, quantifier, placeholder) => {
      const charClass = legacyMap[placeholder];
      return `${charClass}{${quantifier}}`;
    });
  }

  generateRandomString(minLength, maxLength, rng) {
    const length = rng.randomInt(minLength, maxLength);
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars[rng.randomInt(0, chars.length - 1)];
    }
    return result;
  }

  generateNumber(rule, rng) {
    if (rule.decimal > 0) {
      return rng.randomFloat(rule.min, rule.max, rule.decimal);
    }
    return rng.randomInt(rule.min, rule.max);
  }

  generateBoolean(rule, rng) {
    return rng.random() < rule.probability;
  }

  generateDate(rule, rng) {
    const minDate = new Date(rule.min).getTime();
    const maxDate = new Date(rule.max).getTime();
    const randomTime = rng.randomInt(minDate, maxDate);
    return this.formatDate(new Date(randomTime), rule.format);
  }

  formatDate(date, format) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return format
      .replace(/YYYY/g, year)
      .replace(/MM/g, month)
      .replace(/DD/g, day)
      .replace(/HH/g, hours)
      .replace(/mm/g, minutes)
      .replace(/ss/g, seconds);
  }

  generateEnum(rule, rng) {
    return rng.randomWeightedChoice(rule.options, rule.weights);
  }
}

class PatternTokenizer {
  constructor(pattern) {
    this.pattern = pattern;
    this.pos = 0;
    this.tokens = [];
  }

  tokenize() {
    while (this.pos < this.pattern.length) {
      const ch = this.pattern[this.pos];

      if (ch === '\\') {
        this.tokens.push(this.readEscape());
        continue;
      }

      if (ch === '[') {
        this.tokens.push(this.readCharClass());
        continue;
      }

      if (ch === '(') {
        this.tokens.push(this.readGroup());
        continue;
      }

      if (ch === ')') {
        throw new Error(`正则表达式语法错误：位置 ${this.pos} 出现未匹配的 ')'`);
      }

      if (ch === '{') {
        this.tokens.push(this.readQuantifier());
        continue;
      }

      if (ch === '*') {
        this.tokens.push({ type: 'QUANTIFIER', value: '*', min: 0, max: Infinity });
        this.pos++;
        continue;
      }

      if (ch === '+') {
        this.tokens.push({ type: 'QUANTIFIER', value: '+', min: 1, max: Infinity });
        this.pos++;
        continue;
      }

      if (ch === '?') {
        this.tokens.push({ type: 'QUANTIFIER', value: '?', min: 0, max: 1 });
        this.pos++;
        continue;
      }

      if (ch === '|') {
        this.tokens.push({ type: 'ALTERNATION', value: '|' });
        this.pos++;
        continue;
      }

      if (ch === '^') {
        this.tokens.push({ type: 'ANCHOR', value: '^' });
        this.pos++;
        continue;
      }

      if (ch === '$') {
        this.tokens.push({ type: 'ANCHOR', value: '$' });
        this.pos++;
        continue;
      }

      if (ch === '.' ) {
        this.tokens.push({ type: 'ANY', value: '.' });
        this.pos++;
        continue;
      }

      this.tokens.push({ type: 'LITERAL', value: ch });
      this.pos++;
    }

    return this.tokens;
  }

  readEscape() {
    this.pos++;
    if (this.pos >= this.pattern.length) {
      throw new Error('正则表达式语法错误：转义符 \\ 后面缺少字符');
    }

    const ch = this.pattern[this.pos];
    this.pos++;

    if (ch >= '1' && ch <= '9') {
      return { type: 'BACKREFERENCE', value: ch, index: parseInt(ch) };
    }

    const escapeMap = {
      'd': { type: 'CHARCLASS', value: '\\d', chars: '0123456789' },
      'D': { type: 'CHARCLASS', value: '\\D', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~' },
      'w': { type: 'CHARCLASS', value: '\\w', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_' },
      'W': { type: 'CHARCLASS', value: '\\W', chars: ' !"#$%&\'()*+,-./:;<=>?@[\\]^`{|}~' },
      's': { type: 'CHARCLASS', value: '\\s', chars: ' \t\n\r\f\v' },
      'S': { type: 'CHARCLASS', value: '\\S', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_!"#$%&\'()*+,-./:;<=>?@[\\]^`{|}~' },
      'b': { type: 'UNSUPPORTED', value: '\\b', feature: '单词边界 \\b' },
      'B': { type: 'UNSUPPORTED', value: '\\B', feature: '非单词边界 \\B' },
      'n': { type: 'LITERAL', value: '\n' },
      'r': { type: 'LITERAL', value: '\r' },
      't': { type: 'LITERAL', value: '\t' },
      'f': { type: 'LITERAL', value: '\f' },
      'v': { type: 'LITERAL', value: '\v' },
      '0': { type: 'LITERAL', value: '\0' }
    };

    if (escapeMap[ch]) {
      return escapeMap[ch];
    }

    return { type: 'LITERAL', value: ch };
  }

  readCharClass() {
    const startPos = this.pos;
    this.pos++;
    let negated = false;
    let chars = '';
    let ranges = [];

    if (this.pattern[this.pos] === '^') {
      negated = true;
      this.pos++;
    }

    while (this.pos < this.pattern.length && this.pattern[this.pos] !== ']') {
      const ch = this.pattern[this.pos];

      if (ch === '\\' && this.pos + 1 < this.pattern.length) {
        this.pos++;
        const esc = this.pattern[this.pos];
        const escapeMap = {
          'd': '0123456789',
          'D': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
          'w': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_',
          'W': ' !"#$%&\'()*+,-./:;<=>?@[\\]^`{|}~',
          's': ' \t\n\r\f\v',
          'S': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_!"#$%&\'()*+,-./:;<=>?@[\\]^`{|}~',
          'n': '\n',
          'r': '\r',
          't': '\t',
          'f': '\f',
          'v': '\v'
        };
        if (escapeMap[esc]) {
          chars += escapeMap[esc];
        } else {
          chars += esc;
        }
        this.pos++;
        continue;
      }

      if (this.pattern[this.pos + 1] === '-' && this.pos + 2 < this.pattern.length && this.pattern[this.pos + 2] !== ']') {
        const startCh = ch;
        this.pos += 2;
        const endCh = this.pattern[this.pos];
        ranges.push({ start: startCh, end: endCh });
        this.pos++;
        continue;
      }

      chars += ch;
      this.pos++;
    }

    if (this.pos >= this.pattern.length) {
      throw new Error('正则表达式语法错误：字符类缺少闭合 ]');
    }

    this.pos++;

    let allChars = chars;
    for (const range of ranges) {
      for (let c = range.start.charCodeAt(0); c <= range.end.charCodeAt(0); c++) {
        allChars += String.fromCharCode(c);
      }
    }

    if (negated) {
      let allPrintable = '';
      for (let c = 32; c <= 126; c++) {
        allPrintable += String.fromCharCode(c);
      }
      allPrintable += '\n\r\t\f\v';
      const baseSet = new Set(allChars);
      let negatedChars = '';
      for (const c of allPrintable) {
        if (!baseSet.has(c)) {
          negatedChars += c;
        }
      }
      allChars = negatedChars;
    }

    if (allChars.length === 0) {
      allChars = 'x';
    }

    return { type: 'CHARCLASS', value: this.pattern.substring(startPos, this.pos), chars: allChars };
  }

  readGroup() {
    const startPos = this.pos;
    this.pos++;

    if (this.pattern[this.pos] === '?') {
      this.pos++;
      if (this.pos >= this.pattern.length) {
        throw new Error('正则表达式语法错误：分组 (? 后缺少内容');
      }

      const special = this.pattern[this.pos];
      if (special === '=') {
        this.pos++;
        this.skipToGroupEnd();
        return { type: 'UNSUPPORTED', value: this.pattern.substring(startPos, this.pos), feature: '正向先行断言 (?=...)' };
      }
      if (special === '!') {
        this.pos++;
        this.skipToGroupEnd();
        return { type: 'UNSUPPORTED', value: this.pattern.substring(startPos, this.pos), feature: '负向先行断言 (?!...)' };
      }
      if (special === '<') {
        this.pos++;
        if (this.pos < this.pattern.length) {
          if (this.pattern[this.pos] === '=') {
            this.pos++;
            this.skipToGroupEnd();
            return { type: 'UNSUPPORTED', value: this.pattern.substring(startPos, this.pos), feature: '正向后行断言 (?<=...)' };
          }
          if (this.pattern[this.pos] === '!') {
            this.pos++;
            this.skipToGroupEnd();
            return { type: 'UNSUPPORTED', value: this.pattern.substring(startPos, this.pos), feature: '负向后行断言 (?<!...)' };
          }
        }
        this.skipToGroupEnd();
        return { type: 'UNSUPPORTED', value: this.pattern.substring(startPos, this.pos), feature: '命名捕获组 (?<name>...)' };
      }
      if (special === ':') {
        this.pos++;
        const innerTokens = this.readGroupContents();
        const innerTokenizer = new PatternTokenizer('');
        innerTokenizer.tokens = innerTokens;
        const parser = new PatternParser(innerTokens);
        const innerAst = parser.parseAlternation();
        return { type: 'GROUP_NONCAPTURE', value: this.pattern.substring(startPos, this.pos), children: innerAst };
      }
      this.skipToGroupEnd();
      return { type: 'UNSUPPORTED', value: this.pattern.substring(startPos, this.pos), feature: `特殊分组 (?${special}...)` };
    }

    const innerTokens = this.readGroupContents();
    const parser = new PatternParser(innerTokens);
    const innerAst = parser.parseAlternation();
    return { type: 'GROUP_CAPTURE', value: this.pattern.substring(startPos, this.pos), children: innerAst };
  }

  readGroupContents() {
    const tokens = [];
    let depth = 1;

    while (this.pos < this.pattern.length && depth > 0) {
      const ch = this.pattern[this.pos];

      if (ch === '\\') {
        const startPos = this.pos;
        this.pos++;
        if (this.pos < this.pattern.length) {
          const escCh = this.pattern[this.pos];
          if (escCh >= '1' && escCh <= '9') {
            tokens.push({ type: 'BACKREFERENCE', value: escCh, index: parseInt(escCh) });
          } else {
            const escapeMap = {
              'd': { type: 'CHARCLASS', value: '\\d', chars: '0123456789' },
              'D': { type: 'CHARCLASS', value: '\\D', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~' },
              'w': { type: 'CHARCLASS', value: '\\w', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_' },
              'W': { type: 'CHARCLASS', value: '\\W', chars: ' !"#$%&\'()*+,-./:;<=>?@[\\]^`{|}~' },
              's': { type: 'CHARCLASS', value: '\\s', chars: ' \t\n\r\f\v' },
              'S': { type: 'CHARCLASS', value: '\\S', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_!"#$%&\'()*+,-./:;<=>?@[\\]^`{|}~' },
              'b': { type: 'UNSUPPORTED', value: '\\b', feature: '单词边界 \\b' },
              'B': { type: 'UNSUPPORTED', value: '\\B', feature: '非单词边界 \\B' },
              'n': { type: 'LITERAL', value: '\n' },
              'r': { type: 'LITERAL', value: '\r' },
              't': { type: 'LITERAL', value: '\t' },
              'f': { type: 'LITERAL', value: '\f' },
              'v': { type: 'LITERAL', value: '\v' },
              '0': { type: 'LITERAL', value: '\0' }
            };
            if (escapeMap[escCh]) {
              tokens.push(escapeMap[escCh]);
            } else {
              tokens.push({ type: 'LITERAL', value: escCh });
            }
          }
          this.pos++;
        }
        continue;
      }

      if (ch === '[') {
        const tempTokenizer = new PatternTokenizer(this.pattern.substring(this.pos));
        const token = tempTokenizer.readCharClass();
        tokens.push(token);
        this.pos += tempTokenizer.pos;
        continue;
      }

      if (ch === '(') {
        depth++;
        const tempTokenizer = new PatternTokenizer(this.pattern.substring(this.pos));
        const token = tempTokenizer.readGroup();
        tokens.push(token);
        this.pos += tempTokenizer.pos;
        depth--;
        continue;
      }

      if (ch === ')') {
        depth--;
        if (depth === 0) {
          this.pos++;
          break;
        }
        tokens.push({ type: 'LITERAL', value: ch });
        this.pos++;
        continue;
      }

      if (ch === '{') {
        const tempTokenizer = new PatternTokenizer(this.pattern.substring(this.pos));
        const token = tempTokenizer.readQuantifier();
        tokens.push(token);
        this.pos += tempTokenizer.pos;
        continue;
      }

      if (ch === '*') {
        tokens.push({ type: 'QUANTIFIER', value: '*', min: 0, max: Infinity });
        this.pos++;
        continue;
      }

      if (ch === '+') {
        tokens.push({ type: 'QUANTIFIER', value: '+', min: 1, max: Infinity });
        this.pos++;
        continue;
      }

      if (ch === '?') {
        tokens.push({ type: 'QUANTIFIER', value: '?', min: 0, max: 1 });
        this.pos++;
        continue;
      }

      if (ch === '|') {
        tokens.push({ type: 'ALTERNATION', value: '|' });
        this.pos++;
        continue;
      }

      if (ch === '^') {
        tokens.push({ type: 'ANCHOR', value: '^' });
        this.pos++;
        continue;
      }

      if (ch === '$') {
        tokens.push({ type: 'ANCHOR', value: '$' });
        this.pos++;
        continue;
      }

      if (ch === '.') {
        tokens.push({ type: 'ANY', value: '.' });
        this.pos++;
        continue;
      }

      tokens.push({ type: 'LITERAL', value: ch });
      this.pos++;
    }

    if (depth > 0) {
      throw new Error('正则表达式语法错误：分组缺少闭合 )');
    }

    return tokens;
  }

  skipToGroupEnd() {
    let depth = 1;
    while (this.pos < this.pattern.length && depth > 0) {
      const ch = this.pattern[this.pos];
      if (ch === '\\') {
        this.pos += 2;
        continue;
      }
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      this.pos++;
    }
  }

  readQuantifier() {
    const startPos = this.pos;
    this.pos++;
    let content = '';

    while (this.pos < this.pattern.length && this.pattern[this.pos] !== '}') {
      content += this.pattern[this.pos];
      this.pos++;
    }

    if (this.pos >= this.pattern.length) {
      throw new Error('正则表达式语法错误：量词缺少闭合 }');
    }
    this.pos++;

    const parts = content.split(',');
    let min, max;

    if (parts.length === 1) {
      const n = parseInt(parts[0].trim());
      if (isNaN(n)) {
        throw new Error(`正则表达式语法错误：无效的量词 {${content}}`);
      }
      min = max = n;
    } else if (parts.length === 2) {
      const n1 = parseInt(parts[0].trim());
      const n2 = parts[1].trim() === '' ? Infinity : parseInt(parts[1].trim());
      if (isNaN(n1) || isNaN(n2)) {
        throw new Error(`正则表达式语法错误：无效的量词 {${content}}`);
      }
      min = n1;
      max = n2;
    } else {
      throw new Error(`正则表达式语法错误：无效的量词 {${content}}`);
    }

    if (this.pos < this.pattern.length && this.pattern[this.pos] === '?') {
      this.pos++;
    }
    if (this.pos < this.pattern.length && this.pattern[this.pos] === '+') {
      this.pos++;
    }

    return { type: 'QUANTIFIER', value: this.pattern.substring(startPos, this.pos), min, max };
  }
}

class PatternParser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
    this.unsupportedFeatures = [];
  }

  peek() {
    return this.tokens[this.pos];
  }

  next() {
    return this.tokens[this.pos++];
  }

  hasMore() {
    return this.pos < this.tokens.length;
  }

  parse() {
    const result = this.parseAlternation();
    if (this.unsupportedFeatures.length > 0) {
      const features = [...new Set(this.unsupportedFeatures)].join('、');
      throw new Error(`正则表达式模式包含暂不支持的特性：${features}。请修改您的正则表达式。`);
    }
    return result;
  }

  parseAlternation() {
    const branches = [this.parseSequence()];

    while (this.hasMore() && this.peek().type === 'ALTERNATION') {
      this.next();
      branches.push(this.parseSequence());
    }

    if (branches.length === 1) {
      return branches[0];
    }

    return { type: 'ALTERNATION', branches };
  }

  parseSequence() {
    const items = [];

    while (this.hasMore()) {
      const token = this.peek();

      if (token.type === 'ALTERNATION') {
        break;
      }

      if (token.type === 'ANCHOR') {
        this.next();
        continue;
      }

      if (token.type === 'UNSUPPORTED') {
        this.unsupportedFeatures.push(token.feature);
        this.next();
        continue;
      }

      if (token.type === 'QUANTIFIER') {
        throw new Error('正则表达式语法错误：量词前缺少可重复的内容');
      }

      items.push(this.parseQuantified());
    }

    if (items.length === 1) {
      return items[0];
    }

    return { type: 'SEQUENCE', items };
  }

  parseQuantified() {
    const atom = this.parseAtom();

    if (this.hasMore() && this.peek().type === 'QUANTIFIER') {
      const quantifier = this.next();
      return { type: 'QUANTIFIED', atom, min: quantifier.min, max: quantifier.max };
    }

    return atom;
  }

  parseAtom() {
    const token = this.next();

    switch (token.type) {
      case 'LITERAL':
        return { type: 'LITERAL', value: token.value };
      case 'CHARCLASS':
        return { type: 'CHARCLASS', chars: token.chars };
      case 'ANY':
        const allChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_!"#$%&\'()*+,-./:;<=>?@[\\]^`{|}~';
        return { type: 'CHARCLASS', chars: allChars };
      case 'BACKREFERENCE':
        return { type: 'BACKREFERENCE', index: token.index };
      case 'GROUP_CAPTURE':
        return { type: 'GROUP_CAPTURE', children: token.children };
      case 'GROUP_NONCAPTURE':
        return { type: 'GROUP_NONCAPTURE', children: token.children };
      case 'UNSUPPORTED':
        this.unsupportedFeatures.push(token.feature);
        return { type: 'LITERAL', value: '' };
      default:
        return { type: 'LITERAL', value: token.value || 'x' };
    }
  }
}

class PatternEvaluator {
  constructor(rng) {
    this.rng = rng;
    this.captures = [];
  }

  evaluate(ast) {
    this.captures = [];
    return this.evaluateNode(ast);
  }

  evaluateNode(node) {
    switch (node.type) {
      case 'LITERAL':
        return node.value;

      case 'CHARCLASS':
        const chars = node.chars || 'x';
        return chars[this.rng.randomInt(0, chars.length - 1)];

      case 'BACKREFERENCE':
        if (node.index > 0 && node.index <= this.captures.length) {
          return this.captures[node.index - 1];
        }
        return '';

      case 'SEQUENCE':
        return node.items.map(item => this.evaluateNode(item)).join('');

      case 'ALTERNATION':
        const branchIndex = this.rng.randomInt(0, node.branches.length - 1);
        return this.evaluateNode(node.branches[branchIndex]);

      case 'QUANTIFIED': {
        const min = node.min;
        const max = isFinite(node.max) ? node.max : min + this.rng.randomInt(0, 5);
        const count = this.rng.randomInt(min, Math.max(min, max));
        let result = '';
        for (let i = 0; i < count; i++) {
          result += this.evaluateNode(node.atom);
        }
        return result;
      }

      case 'GROUP_CAPTURE': {
        const value = this.evaluateNode(node.children);
        this.captures.push(value);
        return value;
      }

      case 'GROUP_NONCAPTURE':
        return this.evaluateNode(node.children);

      default:
        return '';
    }
  }
}

module.exports = DataGenerator;
