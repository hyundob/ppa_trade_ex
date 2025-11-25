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
    let settlements;
    
    if (contractId && year && month) {
      stmt = db.prepare(`
        SELECT s.*, c.contract_number, c.contract_name,
               g.company_name as generator_name, b.company_name as buyer_name
        FROM settlements s
        LEFT JOIN ppa_contracts c ON s.contract_id = c.id
        LEFT JOIN generators g ON c.generator_id = g.id
        LEFT JOIN buyers b ON c.buyer_id = b.id
        WHERE s.contract_id = ? AND s.year = ? AND s.month = ?
      `);
      settlements = stmt.get(parseInt(contractId, 10), parseInt(year, 10), parseInt(month, 10));
    } else if (contractId) {
      stmt = db.prepare(`
        SELECT s.*, c.contract_number, c.contract_name,
               g.company_name as generator_name, b.company_name as buyer_name
        FROM settlements s
        LEFT JOIN ppa_contracts c ON s.contract_id = c.id
        LEFT JOIN generators g ON c.generator_id = g.id
        LEFT JOIN buyers b ON c.buyer_id = b.id
        WHERE s.contract_id = ?
        ORDER BY s.year DESC, s.month DESC
      `);
      settlements = stmt.all(parseInt(contractId, 10));
    } else {
      stmt = db.prepare(`
        SELECT s.*, c.contract_number, c.contract_name,
               g.company_name as generator_name, b.company_name as buyer_name
        FROM settlements s
        LEFT JOIN ppa_contracts c ON s.contract_id = c.id
        LEFT JOIN generators g ON c.generator_id = g.id
        LEFT JOIN buyers b ON c.buyer_id = b.id
        ORDER BY s.year DESC, s.month DESC
      `);
      settlements = stmt.all();
    }
    
    return NextResponse.json({ settlements });
  } catch (error) {
    console.error('Error fetching settlements:', error);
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
    const { contract_id, year, month, supplied_kwh, unit_price_krw, due_date } = data;
    
    if (!contract_id || !year || !month || supplied_kwh === undefined || !unit_price_krw || !due_date) {
      return NextResponse.json(
        { error: 'All required fields are missing' },
        { status: 400 }
      );
    }
    
    const total_amount_krw = supplied_kwh * unit_price_krw;
    
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO settlements 
      (contract_id, year, month, supplied_kwh, unit_price_krw, total_amount_krw, due_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(contract_id, year, month, supplied_kwh, unit_price_krw, total_amount_krw, due_date);
    
    return NextResponse.json({ success: true, total_amount_krw });
  } catch (error) {
    console.error('Error creating settlement:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

