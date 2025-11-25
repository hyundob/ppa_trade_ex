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
    const { buyer_id, year, month, consumption_kwh } = data;
    
    if (!buyer_id || !year || !month || !consumption_kwh) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }
    
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO power_consumption (buyer_id, year, month, consumption_kwh)
      VALUES (?, ?, ?, ?)
    `);
    
    stmt.run(buyer_id, year, month, consumption_kwh);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving power consumption:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

