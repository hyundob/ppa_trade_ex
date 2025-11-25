/**
 * 초기 관리자 사용자 생성 스크립트
 * 
 * 사용법:
 * npx tsx scripts/init-user.ts <email> <password> <name>
 * 
 * 예시:
 * npx tsx scripts/init-user.ts admin@example.com password123 관리자
 */

import db from '../lib/db';
import { hashPassword } from '../lib/auth';

async function createAdminUser(email: string, password: string, name: string) {
  try {
    const hashedPassword = await hashPassword(password);
    
    const stmt = db.prepare(`
      INSERT INTO users (email, password, name, role)
      VALUES (?, ?, ?, 'admin')
    `);
    
    const result = stmt.run(email, hashedPassword, name);
    
    console.log(`✅ 관리자 사용자가 생성되었습니다. ID: ${result.lastInsertRowid}`);
    console.log(`   이메일: ${email}`);
    console.log(`   이름: ${name}`);
    console.log(`   역할: admin`);
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      console.error('❌ 이미 존재하는 이메일입니다.');
    } else {
      console.error('❌ 오류 발생:', error);
    }
    process.exit(1);
  }
}

const args = process.argv.slice(2);

if (args.length < 3) {
  console.error('사용법: npx tsx scripts/init-user.ts <email> <password> <name>');
  process.exit(1);
}

const [email, password, name] = args;

createAdminUser(email, password, name)
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('오류:', error);
    process.exit(1);
  });

