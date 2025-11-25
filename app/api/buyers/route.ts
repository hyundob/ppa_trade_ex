import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const stmt = db.prepare('SELECT * FROM buyers ORDER BY created_at DESC');
    const buyers = stmt.all();
    
    return NextResponse.json({ buyers });
  } catch (error) {
    console.error('Error fetching buyers:', error);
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
      annual_consumption_kwh,
      re100_target_year,
      re100_target_percentage,
      re100_current_percentage,
    } = data;
    
    if (!company_name || !business_number || !representative_name || !address || !phone || !email) {
      return NextResponse.json(
        { error: 'All required fields are missing' },
        { status: 400 }
      );
    }
    
    const stmt = db.prepare(`
      INSERT INTO buyers (
        company_name, business_number, representative_name, address, phone, email,
        annual_consumption_kwh, re100_target_year, re100_target_percentage, re100_current_percentage
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      company_name,
      business_number,
      representative_name,
      address,
      phone,
      email,
      annual_consumption_kwh || null,
      re100_target_year || null,
      re100_target_percentage || null,
      re100_current_percentage || null
    );
    
    // 이력 기록
    const historyStmt = db.prepare(`
      INSERT INTO buyer_history (buyer_id, changed_by, change_type, new_data)
      VALUES (?, ?, ?, ?)
    `);
    historyStmt.run(result.lastInsertRowid, userId, 'created', JSON.stringify(data));
    
    return NextResponse.json({
      id: Number(result.lastInsertRowid),
      success: true,
    });
  } catch (error: any) {
    console.error('Error creating buyer:', error);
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

