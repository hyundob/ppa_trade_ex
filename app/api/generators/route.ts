import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const stmt = db.prepare('SELECT * FROM generators ORDER BY created_at DESC');
    const generators = stmt.all();
    
    return NextResponse.json({ generators });
  } catch (error) {
    console.error('Error fetching generators:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const data = await req.json();
    const {
      company_name,
      business_number,
      representative_name,
      address,
      phone,
      email,
    } = data;
    
    if (!company_name || !business_number || !representative_name || !address || !phone || !email) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }
    
    const stmt = db.prepare(`
      INSERT INTO generators (company_name, business_number, representative_name, address, phone, email)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      company_name,
      business_number,
      representative_name,
      address,
      phone,
      email
    );
    
    // 이력 기록
    const historyStmt = db.prepare(`
      INSERT INTO generator_history (generator_id, changed_by, change_type, new_data)
      VALUES (?, ?, ?, ?)
    `);
    historyStmt.run(result.lastInsertRowid, userId, 'created', JSON.stringify(data));
    
    return NextResponse.json({
      id: Number(result.lastInsertRowid),
      success: true,
    });
  } catch (error: any) {
    console.error('Error creating generator:', error);
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return NextResponse.json(
        { error: 'Business number already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

