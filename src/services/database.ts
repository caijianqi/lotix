/**
 * 数据库服务 - 使用 Tauri SQL 插件 (SQLite)
 */
import Database from '@tauri-apps/plugin-sql';

let db: Database | null = null;
let initPromise: Promise<Database> | null = null;

async function getDb(): Promise<Database> {
  if (db) return db;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      console.log('[SQL] 正在加载数据库...');
      const instance = await Database.load('sqlite:lottery.db');
      db = instance;
      
      // 检查是否需要初始化数据
      const users = await instance.select<any[]>('SELECT * FROM users WHERE is_deleted = 0');
      if (users.length === 0) {
        console.log('[SQL] 数据库已就绪，当前无初始用户。');
      }
      
      return instance;
    } catch (error) {
      initPromise = null; // 允许重试
      console.error('[SQL] 数据库加载失败:', error);
      throw error;
    }
  })();

  return initPromise;
}

// 用户相关
async function getUsers(): Promise<any[]> {
  const database = await getDb();
  return await database.select<any[]>('SELECT * FROM users WHERE is_deleted = 0 ORDER BY id');
}

async function createUser(data: { name: string; phone?: string; remark?: string }): Promise<number> {
  const database = await getDb();
  const result = await database.execute(
    'INSERT INTO users (name, phone, remark) VALUES (?, ?, ?)',
    [data.name, data.phone || '', data.remark || '']
  );
  return result.lastInsertId as number;
}

async function updateUser(id: number, data: { name?: string; phone?: string; remark?: string }): Promise<void> {
  const database = await getDb();
  const sets: string[] = [];
  const values: any[] = [];

  if (data.name !== undefined) {
    sets.push('name = ?');
    values.push(data.name);
  }
  if (data.phone !== undefined) {
    sets.push('phone = ?');
    values.push(data.phone);
  }
  if (data.remark !== undefined) {
    sets.push('remark = ?');
    values.push(data.remark);
  }

  if (sets.length > 0) {
    sets.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    await database.execute(
      `UPDATE users SET ${sets.join(', ')} WHERE id = ?`,
      values
    );
  }
}

async function deleteUser(id: number): Promise<void> {
  const database = await getDb();
  await database.execute(
    'UPDATE users SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [id]
  );
}

// 记录相关
async function getRecords(): Promise<any[]> {
  const database = await getDb();
  return await database.select(
    'SELECT * FROM records WHERE is_deleted = 0 ORDER BY id DESC'
  );
}

async function getRecordById(id: number): Promise<any> {
  const database = await getDb();
  const result = await database.select<any[]>(
    'SELECT * FROM records WHERE id = ? AND is_deleted = 0',
    [id]
  );
  return result.length > 0 ? result[0] : null;
}

async function createRecord(data: any, details: any[]): Promise<number> {
  const database = await getDb();

  // 插入记录
  const result = await database.execute(
    'INSERT INTO records (bet_date, total_amount, user_id, status, remark) VALUES (?, ?, ?, 1, ?)',
    [data.bet_date, data.total_amount, data.user_id, data.remark || '']
  );

  const recordId = result.lastInsertId as number;

  // 插入明细
  for (const detail of details) {
    await database.execute(
      'INSERT INTO record_details (record_id, number, amount) VALUES (?, ?, ?)',
      [recordId, detail.number, detail.amount]
    );
  }

  return recordId;
}

async function updateRecord(id: number, totalAmount: number, remark: string): Promise<void> {
  const database = await getDb();
  await database.execute(
    'UPDATE records SET total_amount = ?, remark = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [totalAmount, remark, id]
  );
}

async function deleteRecord(id: number): Promise<void> {
  const database = await getDb();
  await database.execute(
    'UPDATE records SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [id]
  );
}

async function getDetailsByRecordId(recordId: number): Promise<any[]> {
  const database = await getDb();
  return await database.select(
    'SELECT * FROM record_details WHERE record_id = ?',
    [recordId]
  );
}

// 统计相关方法
async function getRecordsByDateRange(startDate: string, endDate: string): Promise<any[]> {
  const database = await getDb();
  return await database.select(
    `SELECT * FROM records
     WHERE is_deleted = 0
     AND substr(bet_date, 1, 10) >= ?
     AND substr(bet_date, 1, 10) <= ?
     ORDER BY id DESC`,
    [startDate, endDate]
  );
}

async function getRecordsByUserId(userId: number): Promise<any[]> {
  const database = await getDb();
  return await database.select(
    'SELECT * FROM records WHERE user_id = ? AND is_deleted = 0 ORDER BY id DESC',
    [userId]
  );
}

async function getSummaryByDate(startDate?: string, endDate?: string): Promise<any[]> {
  const database = await getDb();
  let sql = `
    SELECT substr(bet_date, 1, 10) as date, SUM(total_amount) as amount
    FROM records
    WHERE is_deleted = 0
  `;
  const params: any[] = [];

  if (startDate && endDate) {
    sql += ' AND substr(bet_date, 1, 10) >= ? AND substr(bet_date, 1, 10) <= ?';
    params.push(startDate, endDate);
  }

  sql += ' GROUP BY substr(bet_date, 1, 10) ORDER BY date DESC';

  return await database.select(sql, params);
}

async function getSummaryByUser(startDate?: string, endDate?: string): Promise<any[]> {
  const database = await getDb();
  let sql = `
    SELECT r.user_id as userId, u.name as userName, SUM(r.total_amount) as amount
    FROM records r
    LEFT JOIN users u ON r.user_id = u.id
    WHERE r.is_deleted = 0
  `;
  const params: any[] = [];

  if (startDate && endDate) {
    sql += ' AND substr(r.bet_date, 1, 10) >= ? AND substr(r.bet_date, 1, 10) <= ?';
    params.push(startDate, endDate);
  }

  sql += ' GROUP BY r.user_id ORDER BY amount DESC';

  return await database.select(sql, params);
}

async function getDailyStats(startDate?: string, endDate?: string): Promise<any[]> {
  return getSummaryByDate(startDate, endDate);
}

async function getUserStats(startDate?: string, endDate?: string): Promise<any[]> {
  return getSummaryByUser(startDate, endDate);
}

async function getAllDetailsWithAttributes(startDate?: string, endDate?: string): Promise<any[]> {
  const database = await getDb();
  let sql = `
    SELECT d.*
    FROM record_details d
    INNER JOIN records r ON d.record_id = r.id
    WHERE r.is_deleted = 0
  `;
  const params: any[] = [];

  if (startDate && endDate) {
    sql += ' AND substr(r.bet_date, 1, 10) >= ? AND substr(r.bet_date, 1, 10) <= ?';
    params.push(startDate, endDate);
  }

  return await database.select(sql, params);
}

async function getTotalStats(startDate?: string, endDate?: string): Promise<any> {
  const database = await getDb();
  let sql = `
    SELECT
      COALESCE(SUM(total_amount), 0) as totalAmount,
      COUNT(*) as recordCount,
      COUNT(DISTINCT user_id) as userCount
    FROM records
    WHERE is_deleted = 0
  `;
  const params: any[] = [];

  if (startDate && endDate) {
    sql += ' AND substr(bet_date, 1, 10) >= ? AND substr(bet_date, 1, 10) <= ?';
    params.push(startDate, endDate);
  }

  const result = await database.select<any[]>(sql, params);
  const stats = result[0] || { totalAmount: 0, recordCount: 0, userCount: 0 };

  return {
    totalAmount: Number(stats.totalAmount) || 0,
    recordCount: Number(stats.recordCount) || 0,
    userCount: Number(stats.userCount) || 0,
    avgAmount: stats.recordCount > 0 ? stats.totalAmount / stats.recordCount : 0,
  };
}

async function clearAllData(): Promise<void> {
  const database = await getDb();
  await database.execute('DELETE FROM record_details');
  await database.execute('DELETE FROM records');
  await database.execute('DELETE FROM users');
}

// 设置相关
async function getSetting(key: string): Promise<string | null> {
  const database = await getDb();
  const result = await database.select<any[]>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return result.length > 0 ? result[0].value : null;
}

async function setSetting(key: string, value: string): Promise<void> {
  const database = await getDb();
  await database.execute(
    'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
    [key, value]
  );
}

async function getOpenResultHistory(): Promise<any[]> {
  const historyStr = await getSetting('openResultHistory');
  return historyStr ? JSON.parse(historyStr) : [];
}

async function saveOpenResultHistory(history: any[]): Promise<void> {
  await setSetting('openResultHistory', JSON.stringify(history));
}

async function getCurrentOpenNumbers(): Promise<{ numbers: string; date: string } | null> {
  const numbers = await getSetting('openNumbers');
  const date = await getSetting('openNumbersDate');
  if (numbers) {
    return { numbers, date: date || '' };
  }
  return null;
}

async function saveCurrentOpenNumbers(numbers: string, date: string): Promise<void> {
  await setSetting('openNumbers', numbers);
  await setSetting('openNumbersDate', date);
}

async function getDefaultOdds(): Promise<number> {
  const odds = await getSetting('defaultOdds');
  return odds ? parseFloat(odds) : 47.0;
}

async function saveDefaultOdds(odds: number): Promise<void> {
  await setSetting('defaultOdds', odds.toString());
}

const database = {
  async initialize(): Promise<void> {
    await getDb();
    console.log('[SQL DB] 初始化完成');
  },

  async clearAllData(): Promise<void> {
    await clearAllData();
  },

  isReady(): boolean {
    return db !== null;
  },

  async getUsers(): Promise<any[]> {
    return getUsers();
  },

  async createUser(data: { name: string; phone?: string; remark?: string }): Promise<number> {
    return createUser(data);
  },

  async updateUser(id: number, data: { name?: string; phone?: string; remark?: string }): Promise<void> {
    return updateUser(id, data);
  },

  async deleteUser(id: number): Promise<void> {
    return deleteUser(id);
  },

  async getRecords(): Promise<any[]> {
    return getRecords();
  },

  async getRecordById(id: number): Promise<any> {
    return getRecordById(id);
  },

  async createRecord(data: any, details: any[]): Promise<number> {
    return createRecord(data, details);
  },

  async updateRecord(id: number, totalAmount: number, remark: string): Promise<void> {
    return updateRecord(id, totalAmount, remark);
  },

  async deleteRecord(id: number): Promise<void> {
    return deleteRecord(id);
  },

  async getDetailsByRecordId(recordId: number): Promise<any[]> {
    return getDetailsByRecordId(recordId);
  },

  async getRecordsByDateRange(startDate: string, endDate: string): Promise<any[]> {
    return getRecordsByDateRange(startDate, endDate);
  },

  async getRecordsByUserId(userId: number): Promise<any[]> {
    return getRecordsByUserId(userId);
  },

  async getSummaryByDate(startDate?: string, endDate?: string): Promise<any[]> {
    return getSummaryByDate(startDate, endDate);
  },

  async getSummaryByUser(startDate?: string, endDate?: string): Promise<any[]> {
    return getSummaryByUser(startDate, endDate);
  },

  async getDailyStats(startDate?: string, endDate?: string): Promise<any[]> {
    return getDailyStats(startDate, endDate);
  },

  async getUserStats(startDate?: string, endDate?: string): Promise<any[]> {
    return getUserStats(startDate, endDate);
  },

  async getAllDetailsWithAttributes(startDate?: string, endDate?: string): Promise<any[]> {
    return getAllDetailsWithAttributes(startDate, endDate);
  },

  async getTotalStats(startDate?: string, endDate?: string): Promise<any> {
    return getTotalStats(startDate, endDate);
  },

  // 设置相关
  async getOpenResultHistory(): Promise<any[]> {
    return getOpenResultHistory();
  },

  async saveOpenResultHistory(history: any[]): Promise<void> {
    return saveOpenResultHistory(history);
  },

  async getCurrentOpenNumbers(): Promise<{ numbers: string; date: string } | null> {
    return getCurrentOpenNumbers();
  },

  async saveCurrentOpenNumbers(numbers: string, date: string): Promise<void> {
    return saveCurrentOpenNumbers(numbers, date);
  },

  async getDefaultOdds(): Promise<number> {
    return getDefaultOdds();
  },

  async saveDefaultOdds(odds: number): Promise<void> {
    return saveDefaultOdds(odds);
  },
};

export default database;