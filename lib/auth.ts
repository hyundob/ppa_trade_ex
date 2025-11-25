import bcrypt from 'bcryptjs';
import db from './db';

export interface User {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'generator' | 'buyer';
  company_id: number | null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export async function createUser(
  email: string,
  password: string,
  name: string,
  role: 'admin' | 'generator' | 'buyer',
  company_id?: number
): Promise<User> {
  const hashedPassword = await hashPassword(password);
  const stmt = db.prepare(`
    INSERT INTO users (email, password, name, role, company_id)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(email, hashedPassword, name, role, company_id || null);
  
  return {
    id: Number(result.lastInsertRowid),
    email,
    name,
    role,
    company_id: company_id || null,
  };
}

export async function authenticateUser(email: string, password: string): Promise<User | null> {
  const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
  const user = stmt.get(email) as any;
  
  if (!user) {
    return null;
  }
  
  const isValid = await verifyPassword(password, user.password);
  if (!isValid) {
    return null;
  }
  
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    company_id: user.company_id,
  };
}

export function getUserById(id: number): User | null {
  const stmt = db.prepare('SELECT id, email, name, role, company_id FROM users WHERE id = ?');
  const user = stmt.get(id) as any;
  
  if (!user) {
    return null;
  }
  
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    company_id: user.company_id,
  };
}

