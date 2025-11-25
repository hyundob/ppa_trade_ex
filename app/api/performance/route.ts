import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const contractId = req.nextUrl.searchParams.get('contract_id');
    const year = req.nextUrl.searchParams.get('year');
    const month = req.nextUrl.searchParams.get('month');
    
    let stmt;
    let performance;
    
    if (contractId && year && month) {
      stmt = db.prepare(`
        SELECT * FROM contract_performance 
        WHERE contract_id = ? AND year = ? AND month = ?
      `);
      performance = stmt.get(parseInt(contractId, 10), parseInt(year, 10), parseInt(month, 10));
    } else if (contractId) {
      stmt = db.prepare(`
        SELECT * FROM contract_performance 
        WHERE contract_id = ? 
        ORDER BY year DESC, month DESC
      `);
      performance = stmt.all(parseInt(contractId, 10));
    } else {
      stmt = db.prepare('SELECT * FROM contract_performance ORDER BY year DESC, month DESC');
      performance = stmt.all();
    }
    
    return NextResponse.json({ performance });
  } catch (error) {
    console.error('Error fetching performance:', error);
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
    const { contract_id, year, month, supplied_kwh, consumed_kwh } = data;
    
    if (!contract_id || !year || !month || supplied_kwh === undefined || consumed_kwh === undefined) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }
    
    // 이행률 계산
    const fulfillment_rate = (consumed_kwh / supplied_kwh) * 100;
    
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO contract_performance 
      (contract_id, year, month, supplied_kwh, consumed_kwh, fulfillment_rate)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(contract_id, year, month, supplied_kwh, consumed_kwh, fulfillment_rate);
    
    return NextResponse.json({ success: true, fulfillment_rate });
  } catch (error) {
    console.error('Error saving performance:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

