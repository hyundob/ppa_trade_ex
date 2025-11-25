import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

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
        { error: 'Invalid settlement ID' },
        { status: 400 }
      );
    }
    
    const data = await req.json();
    const { payment_status, payment_date } = data;
    
    if (!payment_status) {
      return NextResponse.json(
        { error: 'Payment status is required' },
        { status: 400 }
      );
    }
    
    // 유효한 상태인지 확인
    if (!['pending', 'paid', 'overdue'].includes(payment_status)) {
      return NextResponse.json(
        { error: 'Invalid payment status' },
        { status: 400 }
      );
    }
    
    // 정산 내역이 존재하는지 확인
    const checkStmt = db.prepare('SELECT id FROM settlements WHERE id = ?');
    const existing = checkStmt.get(id);
    
    if (!existing) {
      return NextResponse.json(
        { error: 'Settlement not found' },
        { status: 404 }
      );
    }
    
    const stmt = db.prepare(`
      UPDATE settlements
      SET payment_status = ?, payment_date = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(payment_status, payment_date || null, id);
    
    return NextResponse.json({ 
      success: true,
      message: 'Payment status updated successfully'
    });
  } catch (error) {
    console.error('Error updating settlement:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

