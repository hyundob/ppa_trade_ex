import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // 통계 데이터 수집
    const generatorCount = db.prepare('SELECT COUNT(*) as count FROM generators').get() as { count: number };
    const buyerCount = db.prepare('SELECT COUNT(*) as count FROM buyers').get() as { count: number };
    const contractCount = db.prepare('SELECT COUNT(*) as count FROM ppa_contracts WHERE status = ?').get('active') as { count: number };
    
    // 만료 예정 계약 (30일 이내)
    const expiringContracts = db.prepare(`
      SELECT COUNT(*) as count FROM ppa_contracts
      WHERE status = 'active' 
      AND end_date <= date('now', '+30 days')
      AND end_date >= date('now')
    `).get() as { count: number };
    
    // 총 발전용량
    const totalCapacity = db.prepare(`
      SELECT SUM(capacity_kw) as total FROM power_plants WHERE status = 'active'
    `).get() as { total: number | null };
    
    // 이번 달 정산 대기 건수
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const pendingSettlements = db.prepare(`
      SELECT COUNT(*) as count FROM settlements
      WHERE year = ? AND month = ? AND payment_status = 'pending'
    `).get(currentYear, currentMonth) as { count: number };
    
    return NextResponse.json({
      stats: {
        generatorCount: generatorCount.count,
        buyerCount: buyerCount.count,
        activeContractCount: contractCount.count,
        expiringContractCount: expiringContracts.count,
        totalCapacity: totalCapacity.total || 0,
        pendingSettlements: pendingSettlements.count,
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

