import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(process.cwd(), 'data', 'ppa_trade.db');
const dbDir = path.dirname(dbPath);

// 데이터 디렉토리가 없으면 생성
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// 테이블 생성
export function initDatabase() {
  // 사용자 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'generator', 'buyer')),
      company_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 발전사업자 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS generators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_name TEXT NOT NULL,
      business_number TEXT UNIQUE NOT NULL,
      representative_name TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 발전소 정보 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS power_plants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      generator_id INTEGER NOT NULL,
      plant_name TEXT NOT NULL,
      plant_type TEXT NOT NULL,
      capacity_kw REAL NOT NULL,
      location TEXT NOT NULL,
      license_number TEXT,
      license_date DATE,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (generator_id) REFERENCES generators(id)
    )
  `);

  // 발전사업자 이력 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS generator_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      generator_id INTEGER NOT NULL,
      changed_by INTEGER NOT NULL,
      change_type TEXT NOT NULL,
      old_data TEXT,
      new_data TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (generator_id) REFERENCES generators(id),
      FOREIGN KEY (changed_by) REFERENCES users(id)
    )
  `);

  // RE100 수요기업 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS buyers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_name TEXT NOT NULL,
      business_number TEXT UNIQUE NOT NULL,
      representative_name TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      annual_consumption_kwh REAL,
      re100_target_year INTEGER,
      re100_target_percentage REAL,
      re100_current_percentage REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 전력 사용량 정보 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS power_consumption (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      buyer_id INTEGER NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      consumption_kwh REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (buyer_id) REFERENCES buyers(id),
      UNIQUE(buyer_id, year, month)
    )
  `);

  // RE100 달성 현황 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS re100_achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      buyer_id INTEGER NOT NULL,
      year INTEGER NOT NULL,
      renewable_energy_kwh REAL NOT NULL,
      total_consumption_kwh REAL NOT NULL,
      achievement_percentage REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (buyer_id) REFERENCES buyers(id),
      UNIQUE(buyer_id, year)
    )
  `);

  // 수요기업 이력 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS buyer_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      buyer_id INTEGER NOT NULL,
      changed_by INTEGER NOT NULL,
      change_type TEXT NOT NULL,
      old_data TEXT,
      new_data TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (buyer_id) REFERENCES buyers(id),
      FOREIGN KEY (changed_by) REFERENCES users(id)
    )
  `);

  // PPA 계약서 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS ppa_contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_number TEXT UNIQUE NOT NULL,
      generator_id INTEGER NOT NULL,
      buyer_id INTEGER NOT NULL,
      contract_name TEXT NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      contract_capacity_kw REAL NOT NULL,
      unit_price_krw REAL NOT NULL,
      contract_file_path TEXT,
      template_id INTEGER,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'expired', 'terminated')),
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (generator_id) REFERENCES generators(id),
      FOREIGN KEY (buyer_id) REFERENCES buyers(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // 계약서 템플릿 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS contract_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      template_name TEXT NOT NULL,
      template_file_path TEXT NOT NULL,
      description TEXT,
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // 계약 이행 데이터 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS contract_performance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_id INTEGER NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      supplied_kwh REAL NOT NULL,
      consumed_kwh REAL NOT NULL,
      fulfillment_rate REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (contract_id) REFERENCES ppa_contracts(id),
      UNIQUE(contract_id, year, month)
    )
  `);

  // 정산 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS settlements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_id INTEGER NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      supplied_kwh REAL NOT NULL,
      unit_price_krw REAL NOT NULL,
      total_amount_krw REAL NOT NULL,
      payment_status TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending', 'paid', 'overdue')),
      payment_date DATE,
      due_date DATE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (contract_id) REFERENCES ppa_contracts(id),
      UNIQUE(contract_id, year, month)
    )
  `);

  // 알림 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      related_id INTEGER,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);
}

// 초기화 실행
initDatabase();

export default db;

