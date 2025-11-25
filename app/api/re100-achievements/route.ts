import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function POST(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const data = await req.json();
    const { buyer_id, year, renewable_energy_kwh, total_consumption_kwh } = data;
    
    if (!buyer_id || !year || renewable_energy_kwh === undefined || total_consumption_kwh === undefined) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }
    
    const achievement_percentage = (renewable_energy_kwh / total_consumption_kwh) * 100;
    
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO re100_achievements 
      (buyer_id, year, renewable_energy_kwh, total_consumption_kwh, achievement_percentage)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    stmt.run(buyer_id, year, renewable_energy_kwh, total_consumption_kwh, achievement_percentage);
    
    // buyer 테이블의 re100_current_percentage 업데이트
    const updateStmt = db.prepare(`
      UPDATE buyers SET re100_current_percentage = ? WHERE id = ?
    `);
    updateStmt.run(achievement_percentage, buyer_id);
    
    return NextResponse.json({ success: true, achievement_percentage });
  } catch (error) {
    console.error('Error saving RE100 achievement:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

