/**
 * 文本快捷录入解析器
 * 用于解析用户粘贴的投注消息
 */

import { LunarMagicUtil } from './LunarMagicUtil';

// 生肖列表
const ZODIAC_LIST = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

/**
 * 解析结果项
 */
export interface ParsedItem {
  target: string | number; // 生肖名 或 具体的1-49数字
  type: 'zodiac' | 'number'; // 类型
  amount: number; // 单个号码的金额
  totalAmount: number; // 该项的总金额（生肖=号码数*单注金额，号码=单注金额）
  numbers?: number[]; // 生肖对应的号码列表
}

/**
 * 解析结果
 */
export interface ParseResult {
  items: ParsedItem[];
  totalAmount: number;
  originalText: string;
}

/**
 * 快捷输入解析器
 */
export class QuickInputParser {
  /**
   * 解析文本输入
   * @param text 用户输入的文本
   * @returns 解析结果
   */
  static parse(text: string): ParseResult {
    const originalText = text.trim();

    if (!originalText) {
      return {
        items: [],
        totalAmount: 0,
        originalText,
      };
    }

    // 1. 按换行符、逗号、分号分割成多组
    const groups = this.splitIntoGroups(originalText);

    // 2. 解析每一组
    const items: ParsedItem[] = [];
    let totalAmount = 0;

    for (const group of groups) {
      const parsed = this.parseGroup(group);
      items.push(...parsed.items);
      totalAmount += parsed.items.reduce((sum, item) => sum + item.totalAmount, 0);
    }

    return {
      items,
      totalAmount,
      originalText,
    };
  }

  /**
   * 按换行、逗号、分号分割成多组
   */
  private static splitIntoGroups(text: string): string[] {
    const groups = text
      .split(/[\n,，;；]+/)
      .map(g => g.trim())
      .filter(g => g.length > 0);

    return groups;
  }

  /**
   * 解析单组文本
   */
  private static parseGroup(group: string): { items: ParsedItem[]; groupAmount: number } {
    const items: ParsedItem[] = [];
    let groupAmount = 0;
    let remaining = '';

    const cleaned = this.cleanGroupText(group);

    if (!cleaned) {
      return { items, groupAmount };
    }

    const amountMatch = cleaned.match(/(\d+)\s*$/);
    let amount = 0;

    if (amountMatch) {
      amount = parseInt(amountMatch[1], 10);
      groupAmount = amount;
      remaining = cleaned.slice(0, amountMatch.index).trim();
    } else {
      remaining = cleaned;
    }

    if (!remaining) {
      return { items, groupAmount };
    }

    const targets = remaining.split(/[\s,，、]+/).filter(t => t.length > 0);

    for (const target of targets) {
      const parsed = this.parseTarget(target, amount);
      if (parsed) {
        items.push(parsed);
      }
    }

    return { items, groupAmount };
  }

  /**
   * 清理组文本，过滤冗余词汇
   */
  private static cleanGroupText(text: string): string {
    const redundantWords = ['各', '买', '投', '注', '元', '块', '各注', '每', '分别'];

    let result = text;
    for (const word of redundantWords) {
      result = result.replace(new RegExp(word, 'g'), ' ');
    }

    result = result.replace(/\s+/g, ' ').trim();

    return result;
  }

  /**
   * 获取指定生肖对应的所有号码
   */
  private static getZodiacNumbers(zodiac: string): number[] {
    const currentYear = new Date().getFullYear().toString();
    const numbers: number[] = [];
    for (let i = 1; i <= 49; i++) {
      if (LunarMagicUtil.getZodiacByNumber(i, currentYear) === zodiac) {
        numbers.push(i);
      }
    }
    return numbers;
  }

  /**
   * 解析单个目标（生肖或数字）
   */
  private static parseTarget(target: string, defaultAmount: number): ParsedItem | null {
    const trimmed = target.trim();
    if (!trimmed) return null;

    // 检查是否是生肖
    if (this.isZodiac(trimmed)) {
      const numbers = this.getZodiacNumbers(trimmed);
      return {
        target: trimmed,
        type: 'zodiac',
        amount: defaultAmount,
        totalAmount: numbers.length * defaultAmount,
        numbers,
      };
    }

    // 检查是否是数字（1-49）
    const num = parseInt(trimmed, 10);
    if (!isNaN(num) && num >= 1 && num <= 49) {
      return {
        target: num,
        type: 'number',
        amount: defaultAmount,
        totalAmount: defaultAmount,
      };
    }

    return null;
  }

  /**
   * 判断是否是生肖
   */
  private static isZodiac(text: string): boolean {
    return ZODIAC_LIST.includes(text);
  }

  /**
   * 验证解析结果
   */
  static validate(text: string): { valid: boolean; errors: string[] } {
    const result = this.parse(text);
    const errors: string[] = [];

    if (result.items.some(item => item.amount === 0)) {
      errors.push('存在未指定金额的投注项');
    }

    if (result.items.length === 0 && text.trim().length > 0) {
      errors.push('无法解析输入内容，请检查格式');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * 格式化解析结果为可读字符串（用于预览）
   */
  static formatPreview(result: ParseResult): string {
    if (result.items.length === 0) {
      return '无有效解析结果';
    }

    const lines: string[] = [];

    const zodiacItems = result.items.filter(i => i.type === 'zodiac');
    const numberItems = result.items.filter(i => i.type === 'number');

    if (zodiacItems.length > 0) {
      lines.push('生肖: ' + zodiacItems.map(i => {
        const nums = i.numbers?.join(',') || '';
        return `${i.target}(${nums})=${i.totalAmount}`;
      }).join(', '));
    }

    if (numberItems.length > 0) {
      lines.push('号码: ' + numberItems.map(i => `${i.target}=${i.totalAmount}`).join(', '));
    }

    lines.push(`总金额: ¥${result.totalAmount}`);

    return lines.join('\n');
  }
}

export default QuickInputParser;