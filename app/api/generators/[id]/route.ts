import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Next.js 16에서 params가 Promise일 수 있음
    const resolvedParams = params instanceof Promise ? await params : params;
    const id = parseInt(resolvedParams.id, 10);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'Invalid generator ID' },
        { status: 400 }
      );
    }
    
    const stmt = db.prepare('SELECT * FROM generators WHERE id = ?');
    const generator = stmt.get(id);
    
    if (!generator) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    
    // 발전소 정보도 함께 가져오기
    const plantsStmt = db.prepare('SELECT * FROM power_plants WHERE generator_id = ?');
    const plants = plantsStmt.all(id);
    
    return NextResponse.json({ generator, plants });
  } catch (error) {
    console.error('Error fetching generator:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Next.js 16에서 params가 Promise일 수 있음
    const resolvedParams = params instanceof Promise ? await params : params;
    const id = parseInt(resolvedParams.id, 10);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'Invalid generator ID' },
        { status: 400 }
      );
    }
    const data = await req.json();
    
    // 기존 데이터 가져오기
    const getStmt = db.prepare('SELECT * FROM generators WHERE id = ?');
    const oldData = getStmt.get(id);
    
    if (!oldData) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    
    const {
      company_name,
      business_number,
      representative_name,
      address,
      phone,
      email,
    } = data;
    
    const stmt = db.prepare(`
      UPDATE generators
      SET company_name = ?, business_number = ?, representative_name = ?,
          address = ?, phone = ?, email = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(
      company_name,
      business_number,
      representative_name,
      address,
      phone,
      email,
      id
    );
    
    // 이력 기록
    const historyStmt = db.prepare(`
      INSERT INTO generator_history (generator_id, changed_by, change_type, old_data, new_data)
      VALUES (?, ?, ?, ?, ?)
    `);
    historyStmt.run(id, userId, 'updated', JSON.stringify(oldData), JSON.stringify(data));
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating generator:', error);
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

