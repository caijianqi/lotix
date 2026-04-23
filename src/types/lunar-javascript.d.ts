declare module 'lunar-javascript' {
  export class Solar {
    static fromDate(date: Date): Solar;
    static fromYmd(year: number, month: number, day: number): Solar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    toString(): string;
  }

  export class Lunar {
    static fromSolar(solar: Solar): Lunar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getYearSheng(): string;
    getYearZhi(): string;
    getMonthZhi(): string;
    getDayZhi(): string;
    toString(): string;
  }

  export class LunarYear {
    static fromYear(year: number): LunarYear;
    getYear(): number;
    getZhongDian(): number[];
    getNongLi(): string;
    getGan(): string;
    getZhi(): string;
  }

  export class DaYun {
    static fromYear(year: number): DaYun;
    getStartYear(): number;
    getEndYear(): number;
  }
}