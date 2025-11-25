import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const stmt = db.prepare(`
      SELECT 
        c.*,
        g.company_name as generator_name,
        b.company_name as buyer_name
      FROM ppa_contracts c
      LEFT JOIN generators g ON c.generator_id = g.id
      LEFT JOIN buyers b ON c.buyer_id = b.id
      ORDER BY c.created_at DESC
    `);
    const contracts = stmt.all();
    
    return NextResponse.json({ contracts });
  } catch (error) {
    console.error('Error fetching contracts:', error);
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
      contract_number,
      generator_id,
      buyer_id,
      contract_name,
      start_date,
      end_date,
      contract_capacity_kw,
      unit_price_krw,
      contract_file_path,
      template_id,
    } = data;
    
    if (!contract_number || !generator_id || !buyer_id || !contract_name || 
        !start_date || !end_date || !contract_capacity_kw || !unit_price_krw) {
      return NextResponse.json(
        { error: 'All required fields are missing' },
        { status: 400 }
      );
    }
    
    const stmt = db.prepare(`
      INSERT INTO ppa_contracts (
        contract_number, generator_id, buyer_id, contract_name,
        start_date, end_date, contract_capacity_kw, unit_price_krw,
        contract_file_path, template_id, created_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      contract_number,
      generator_id,
      buyer_id,
      contract_name,
      start_date,
      end_date,
      contract_capacity_kw,
      unit_price_krw,
      contract_file_path || null,
      template_id || null,
      userId
    );
    
    return NextResponse.json({
      id: Number(result.lastInsertRowid),
      success: true,
    });
  } catch (error: any) {
    console.error('Error creating contract:', error);
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return NextResponse.json(
        { error: 'Contract number already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

