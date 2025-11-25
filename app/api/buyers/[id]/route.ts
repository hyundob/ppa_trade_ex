import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const id = parseInt(params.id, 10);
    const stmt = db.prepare('SELECT * FROM buyers WHERE id = ?');
    const buyer = stmt.get(id);
    
    if (!buyer) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    
    // 전력 사용량 정보도 함께 가져오기
    const consumptionStmt = db.prepare(`
      SELECT * FROM power_consumption WHERE buyer_id = ? ORDER BY year DESC, month DESC
    `);
    const consumption = consumptionStmt.all(id);
    
    // RE100 달성 현황도 함께 가져오기
    const achievementStmt = db.prepare(`
      SELECT * FROM re100_achievements WHERE buyer_id = ? ORDER BY year DESC
    `);
    const achievements = achievementStmt.all(id);
    
    return NextResponse.json({ buyer, consumption, achievements });
  } catch (error) {
    console.error('Error fetching buyer:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const id = parseInt(params.id, 10);
    const data = await req.json();
    
    // 기존 데이터 가져오기
    const getStmt = db.prepare('SELECT * FROM buyers WHERE id = ?');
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
      annual_consumption_kwh,
      re100_target_year,
      re100_target_percentage,
      re100_current_percentage,
    } = data;
    
    const stmt = db.prepare(`
      UPDATE buyers
      SET company_name = ?, business_number = ?, representative_name = ?,
          address = ?, phone = ?, email = ?,
          annual_consumption_kwh = ?, re100_target_year = ?,
          re100_target_percentage = ?, re100_current_percentage = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(
      company_name,
      business_number,
      representative_name,
      address,
      phone,
      email,
      annual_consumption_kwh || null,
      re100_target_year || null,
      re100_target_percentage || null,
      re100_current_percentage || null,
      id
    );
    
    // 이력 기록
    const historyStmt = db.prepare(`
      INSERT INTO buyer_history (buyer_id, changed_by, change_type, old_data, new_data)
      VALUES (?, ?, ?, ?, ?)
    `);
    historyStmt.run(id, userId, 'updated', JSON.stringify(oldData), JSON.stringify(data));
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating buyer:', error);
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

