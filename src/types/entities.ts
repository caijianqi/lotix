/**
 * 用户实体类
 */
export interface User {
  id: number;
  name: string;
  phone?: string;
  remark?: string;
  created_at: string;
  updated_at: string;
  is_deleted: number;
}

/**
 * 投注记录实体类
 */
export interface BetRecord {
  id: number;
  bet_date: string;
  total_amount: number;
  user_id: number;
  status: number;
  remark?: string;
  created_at: string;
  updated_at: string;
  is_deleted: number;
}

/**
 * 为了向后兼容，导出为 Record 的别名
 */
export type Record = BetRecord;

/**
 * 投注明细实体类
 */
export interface RecordDetail {
  id: number;
  record_id: number;
  number: number;
  amount: number;
  created_at: string;
}

/**
 * 玩法类型枚举（只保留特码）
 */
export type BetType = 'special';

/**
 * 玩法类型映射
 */
export const BetTypeLabels = {
  special: '特码',
} as const;

/**
 * 创建用户DTO
 */
export interface CreateUserDto {
  name: string;
  phone?: string;
  remark?: string;
}

/**
 * 更新用户DTO
 */
export interface UpdateUserDto {
  id: number;
  name?: string;
  phone?: string;
  remark?: string;
}

/**
 * 创建投注记录DTO
 */
export interface CreateRecordDto {
  bet_date: string;
  total_amount: number;
  user_id: number;
  remark?: string;
}

/**
 * 投注明细DTO
 */
export interface CreateRecordDetailDto {
  record_id: number;
  number: number;
  bet_type: BetType;
  amount: number;
  odds?: number;
}

/**
 * 完整投注记录（含明细）
 */
export interface RecordWithDetails extends Record {
  details: RecordDetail[];
  user?: User;
}

/**
 * 按日期汇总结果
 */
export interface SummaryByDate {
  date: string;
  amount: number;
}

/**
 * 按投注人汇总结果
 */
export interface SummaryByUser {
  userId: number;
  userName: string;
  amount: number;
}