/**
 * 数筹生肖五行工具类
 * 用于计算 1-49 号码对应的生肖、五行和波色
 */
import { LunarYear } from 'lunar-javascript';

// 波色对应表（香港彩票官方规则）
// 红波：1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46
// 蓝波：3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48
// 绿波：5,6,11,16,17,21,22,27,28,32,33,38,39,43,44,49
const WAVE_COLORS: Record<number, string> = {
  1: '红', 2: '红',
  3: '蓝', 4: '蓝',
  5: '绿', 6: '绿',
  7: '红', 8: '红',
  9: '蓝', 10: '蓝',
  11: '绿',
  12: '红', 13: '红',
  14: '蓝', 15: '蓝',
  16: '绿', 17: '绿',
  18: '红', 19: '红',
  20: '蓝',
  21: '绿', 22: '绿',
  23: '红', 24: '红',
  25: '蓝', 26: '蓝',
  27: '绿', 28: '绿',
  29: '红', 30: '红',
  31: '蓝',
  32: '绿', 33: '绿',
  34: '红', 35: '红',
  36: '蓝', 37: '蓝',
  38: '绿', 39: '绿',
  40: '红',
  41: '蓝', 42: '蓝',
  43: '绿', 44: '绿',
  45: '红', 46: '红',
  47: '绿', 48: '绿',
  49: '绿',
};

// 五行纳音对应表（六十甲子纳音）
const NAYIN_MAP: Record<string, { element: string; nayin: string }> = {
  '甲子': { element: '金', nayin: '海中金' },
  '乙丑': { element: '金', nayin: '海中金' },
  '丙寅': { element: '火', nayin: '炉中火' },
  '丁卯': { element: '火', nayin: '炉中火' },
  '戊辰': { element: '木', nayin: '大林木' },
  '己巳': { element: '木', nayin: '大林木' },
  '庚午': { element: '土', nayin: '路旁土' },
  '辛未': { element: '土', nayin: '路旁土' },
  '壬申': { element: '金', nayin: '剑锋金' },
  '癸酉': { element: '金', nayin: '剑锋金' },
  '甲戌': { element: '火', nayin: '山头火' },
  '乙亥': { element: '火', nayin: '山头火' },
  '丙子': { element: '水', nayin: '涧下水' },
  '丁丑': { element: '水', nayin: '涧下水' },
  '戊寅': { element: '土', nayin: '城头土' },
  '己卯': { element: '土', nayin: '城头土' },
  '庚辰': { element: '金', nayin: '白蜡金' },
  '辛巳': { element: '金', nayin: '白蜡金' },
  '壬午': { element: '木', nayin: '杨柳木' },
  '癸未': { element: '木', nayin: '杨柳木' },
  '甲申': { element: '水', nayin: '井泉水' },
  '乙酉': { element: '水', nayin: '井泉水' },
  '丙戌': { element: '土', nayin: '屋上土' },
  '丁亥': { element: '土', nayin: '屋上土' },
  '戊子': { element: '火', nayin: '霹雳火' },
  '己丑': { element: '火', nayin: '霹雳火' },
  '庚寅': { element: '木', nayin: '松柏木' },
  '辛卯': { element: '木', nayin: '松柏木' },
  '壬辰': { element: '水', nayin: '长流水' },
  '癸巳': { element: '水', nayin: '长流水' },
  '甲午': { element: '金', nayin: '砂石金' },
  '乙未': { element: '金', nayin: '砂石金' },
  '丙申': { element: '火', nayin: '山下火' },
  '丁酉': { element: '火', nayin: '山下火' },
  '戊戌': { element: '木', nayin: '平地木' },
  '己亥': { element: '木', nayin: '平地木' },
  '庚子': { element: '土', nayin: '壁上土' },
  '辛丑': { element: '土', nayin: '壁上土' },
  '壬寅': { element: '金', nayin: '金箔金' },
  '癸卯': { element: '金', nayin: '金箔金' },
  '甲辰': { element: '火', nayin: '覆灯火' },
  '乙巳': { element: '火', nayin: '覆灯火' },
  '丙午': { element: '水', nayin: '天河水' },
  '丁未': { element: '水', nayin: '天河水' },
  '戊申': { element: '土', nayin: '大驿土' },
  '己酉': { element: '土', nayin: '大驿土' },
  '庚戌': { element: '金', nayin: '钗钏金' },
  '辛亥': { element: '金', nayin: '钗钏金' },
  '壬子': { element: '木', nayin: '桑柘木' },
  '癸丑': { element: '木', nayin: '桑柘木' },
  '甲寅': { element: '水', nayin: '大溪水' },
  '乙卯': { element: '水', nayin: '大溪水' },
  '丙辰': { element: '土', nayin: '砂石土' },
  '丁巳': { element: '土', nayin: '砂石土' },
  '戊午': { element: '火', nayin: '天上火' },
  '己未': { element: '火', nayin: '天上火' },
  '庚申': { element: '木', nayin: '石榴木' },
  '辛酉': { element: '木', nayin: '石榴木' },
  '壬戌': { element: '水', nayin: '大海水' },
  '癸亥': { element: '水', nayin: '大海水' },
};

export interface NumberInfo {
  number: number;
  zodiac: string;
  element: string;
  color: string;
}

export interface LunarYearInfo {
  year: string;
  zodiac: string;
  ganzhi: string;
}

/**
 * 数筹生肖五行工具类
 */
export class LunarMagicUtil {
  /**
   * 获取当前农历年信息
   */
  static getCurrentLunarYear(): LunarYearInfo {
    const lunarYear = LunarYear.fromYear(new Date().getFullYear());
    const yearGan = lunarYear.getGan();
    const yearZhi = lunarYear.getZhi();

    return {
      year: lunarYear.getYear().toString(),
      zodiac: yearZhi ? this.getZodiacFromZhi(yearZhi) : '',
      ganzhi: yearGan + yearZhi,
    };
  }

  /**
   * 根据地支获取生肖
   */
  private static getZodiacFromZhi(zhi: string): string {
    const zhiMap: Record<string, string> = {
      '子': '鼠', '丑': '牛', '寅': '虎', '卯': '兔',
      '辰': '龙', '巳': '蛇', '午': '马', '未': '羊',
      '申': '猴', '酉': '鸡', '戌': '狗', '亥': '猪',
    };
    return zhiMap[zhi] || '';
  }

  /**
   * 获取指定年份的农历年信息
   * @param lunarYear 农历年（年份字符串，如 '2024'）
   */
  static getLunarYearInfoByYear(lunarYear: string): LunarYearInfo {
    const yearNum = parseInt(lunarYear, 10);
    if (isNaN(yearNum)) {
      throw new Error('无效的农历年份');
    }

    const lunarYearObj = LunarYear.fromYear(yearNum);
    const yearGan = lunarYearObj.getGan();
    const yearZhi = lunarYearObj.getZhi();

    return {
      year: yearNum.toString(),
      zodiac: this.getZodiacFromZhi(yearZhi),
      ganzhi: yearGan + yearZhi,
    };
  }

  /**
   * 根据号码获取生肖
   * 规则：从当年生肖开始，按降序排列（鼠→猪→狗→鸡→猴→羊→马→蛇→龙→兔→虎→牛）
   * @param num 号码 1-49
   * @param lunarYear 农历年（年份字符串，如 '2026'）
   */
  static getZodiacByNumber(num: number, lunarYear: string): string {
    if (num < 1 || num > 49) {
      throw new Error('号码必须在 1-49 之间');
    }

    // 降序生肖顺序
    const descendingOrder = ['鼠', '猪', '狗', '鸡', '猴', '羊', '马', '蛇', '龙', '兔', '虎', '牛'];

    // 获取该年的生肖
    const yearInfo = this.getLunarYearInfoByYear(lunarYear);
    const currentZodiacIndex = descendingOrder.indexOf(yearInfo.zodiac);

    // 从当年生肖开始，按降序排列
    const offset = (num - 1) % 12;
    const zodiacIndex = (currentZodiacIndex + offset) % 12;
    return descendingOrder[zodiacIndex];
  }

  /**
   * 根据生肖获取所有对应号码
   * @param zodiac 生肖名称
   * @param lunarYear 农历年
   */
  static getNumbersByZodiac(zodiac: string, lunarYear: string): number[] {
    const numbers: number[] = [];
    for (let i = 1; i <= 49; i++) {
      if (this.getZodiacByNumber(i, lunarYear) === zodiac) {
        numbers.push(i);
      }
    }
    return numbers;
  }

  /**
   * 根据号码获取五行
   * 规则：根据六十甲子纳音表确定
   * @param num 号码 1-49
   * @param lunarYear 农历年（年份字符串，如 '2024'）
   */
  static getElementByNumber(num: number, lunarYear: string): string {
    if (num < 1 || num > 49) {
      throw new Error('号码必须在 1-49 之间');
    }

    // 获取该年的天干地支
    const yearInfo = this.getLunarYearInfoByYear(lunarYear);

    // 计算该号码对应的天干地支
    const ganZhi = this.getGanzhiByNumber(num, yearInfo.ganzhi);

    // 从纳音表获取五行
    const nayin = NAYIN_MAP[ganZhi];
    return nayin ? nayin.element : '土';
  }

  /**
   * 根据号码获取纳音
   * @param num 号码 1-49
   * @param lunarYear 农历年
   */
  static getNayinByNumber(num: number, lunarYear: string): string {
    const yearInfo = this.getLunarYearInfoByYear(lunarYear);
    const ganZhi = this.getGanzhiByNumber(num, yearInfo.ganzhi);
    const nayin = NAYIN_MAP[ganZhi];
    return nayin ? nayin.nayin : '土';
  }

  /**
   * 根据号码获取波色
   * @param num 号码 1-49
   */
  static getWaveColorByNumber(num: number): string {
    if (num < 1 || num > 49) {
      throw new Error('号码必须在 1-49 之间');
    }
    return WAVE_COLORS[num] || '红';
  }

  /**
   * 根据号码计算对应的天干地支
   * 规则：从当年年支开始，号码每增加1，地支向前一位，天干也向前一位
   * @param num 号码
   * @param yearGanzhi 当年天干地支
   */
  private static getGanzhiByNumber(num: number, yearGanzhi: string): string {
    // 获取年支索引
    const zhiChar = yearGanzhi[1];
    const zhiChars = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    const zhiIndex = zhiChars.indexOf(zhiChar);

    // 获取年干索引
    const ganChar = yearGanzhi[0];
    const ganChars = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
    const ganIndex = ganChars.indexOf(ganChar);

    // 计算该号码对应的天干地支（逆时针）
    // 号码增加时，天干和地支都向前移动
    const offset = (num - 1) % 60; // 60年一周期

    // 使用60甲子表的偏移
    const targetGanIndex = (ganIndex + offset) % 10;
    const targetZhiIndex = (zhiIndex + offset) % 12;

    return ganChars[targetGanIndex] + zhiChars[targetZhiIndex];
  }

  /**
   * 生成指定年份的完整号码映射表
   * @param lunarYear 农历年（年份字符串，如 '2024'）
   */
  static generateCurrentYearMap(lunarYear: string): NumberInfo[] {
    const result: NumberInfo[] = [];

    for (let num = 1; num <= 49; num++) {
      result.push({
        number: num,
        zodiac: this.getZodiacByNumber(num, lunarYear),
        element: this.getElementByNumber(num, lunarYear),
        color: this.getWaveColorByNumber(num),
      });
    }

    return result;
  }

  /**
   * 生成当前年份的完整号码映射表（使用当前农历年）
   */
  static generateCurrentYearMapWithNow(): NumberInfo[] {
    const yearInfo = this.getCurrentLunarYear();
    return this.generateCurrentYearMap(yearInfo.year);
  }
}

export default LunarMagicUtil;