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
    const stmt = db.prepare(`
      SELECT 
        c.*,
        g.company_name as generator_name,
        b.company_name as buyer_name
      FROM ppa_contracts c
      LEFT JOIN generators g ON c.generator_id = g.id
      LEFT JOIN buyers b ON c.buyer_id = b.id
      WHERE c.id = ?
    `);
    const contract = stmt.get(id);
    
    if (!contract) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    
    return NextResponse.json({ contract });
  } catch (error) {
    console.error('Error fetching contract:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

