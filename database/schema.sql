-- =============================================
-- 数筹数据统计 App 数据库表结构
-- =============================================

-- 1. 投注人管理表
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COMMENT '投注人姓名',
    phone TEXT COMMENT '联系电话',
    remark TEXT COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_deleted INTEGER DEFAULT 0
);

-- 索引：按姓名查询
CREATE INDEX IF NOT EXISTS idx_users_name ON users(name);
CREATE INDEX IF NOT EXISTS idx_users_is_deleted ON users(is_deleted);

-- 2. 投注主表
CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    period TEXT NOT NULL COMMENT '期数，例如：2025040',
    bet_date DATE NOT NULL COMMENT '投注日期',
    total_amount DECIMAL(10, 2) DEFAULT 0 COMMENT '当日总金额',
    user_id INTEGER NOT NULL COMMENT '关联投注人ID',
    status INTEGER DEFAULT 1 COMMENT '状态：1=正常，0=已取消',
    remark TEXT COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_deleted INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 索引：支持按期数、日期、投注人查询
CREATE INDEX IF NOT EXISTS idx_records_period ON records(period);
CREATE INDEX IF NOT EXISTS idx_records_bet_date ON records(bet_date);
CREATE INDEX IF NOT EXISTS idx_records_user_id ON records(user_id);
CREATE INDEX IF NOT EXISTS idx_records_period_date_user ON records(period, bet_date, user_id);

-- 3. 投注明细表
CREATE TABLE IF NOT EXISTS record_details (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_id INTEGER NOT NULL COMMENT '关联投注主表ID',
    number INTEGER NOT NULL COMMENT '选择的号码 1-49',
    bet_type TEXT NOT NULL COMMENT '玩法类型：single(单), double(双), zodiac(生肖), special(特码)',
    amount DECIMAL(10, 2) NOT NULL COMMENT '单注金额',
    odds DECIMAL(5, 2) DEFAULT 1.0 COMMENT '赔率',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (record_id) REFERENCES records(id) ON DELETE CASCADE
);

-- 索引：支持按号码、玩法、关联查询
CREATE INDEX IF NOT EXISTS idx_record_details_record_id ON record_details(record_id);
CREATE INDEX IF NOT EXISTS idx_record_details_number ON record_details(number);
CREATE INDEX IF NOT EXISTS idx_record_details_bet_type ON record_details(bet_type);

-- =============================================
-- 视图：便于汇总分析
-- =============================================

-- 投注汇总视图（按期数+日期+投注人）
CREATE VIEW IF NOT EXISTS v_record_summary AS
SELECT
    r.id,
    r.period,
    r.bet_date,
    u.name AS user_name,
    u.id AS user_id,
    r.total_amount,
    r.status,
    r.remark,
    r.created_at
FROM records r
LEFT JOIN users u ON r.user_id = u.id
WHERE r.is_deleted = 0;

-- 明细汇总视图
CREATE VIEW IF NOT EXISTS v_detail_summary AS
SELECT
    rd.id AS detail_id,
    rd.record_id,
    r.period,
    r.bet_date,
    u.name AS user_name,
    rd.number,
    rd.bet_type,
    rd.amount,
    rd.odds,
    rd.amount * rd.odds AS potential_win
FROM record_details rd
JOIN records r ON rd.record_id = r.id
LEFT JOIN users u ON r.user_id = u.id
WHERE r.is_deleted = 0;

-- =============================================
-- 初始化数据（可选）
-- =============================================

-- 插入默认管理员用户（如果不存在）
INSERT OR IGNORE INTO users (name, phone, remark)
VALUES ('管理员', '13800000000', '系统管理员账户');