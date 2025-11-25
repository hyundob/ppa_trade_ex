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
    
    const resolvedParams = params instanceof Promise ? await params : params;
    const id = parseInt(resolvedParams.id, 10);
    
    const stmt = db.prepare('SELECT * FROM power_plants WHERE id = ?');
    const plant = stmt.get(id);
    
    if (!plant) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    
    return NextResponse.json({ plant });
  } catch (error) {
    console.error('Error fetching power plant:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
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
    
    const resolvedParams = params instanceof Promise ? await params : params;
    const id = parseInt(resolvedParams.id, 10);
    
    const data = await req.json();
    const {
      plant_name,
      plant_type,
      capacity_kw,
      location,
      license_number,
      license_date,
      status,
    } = data;
    
    if (!plant_name || !plant_type || !capacity_kw || !location) {
      return NextResponse.json(
        { error: 'Required fields are missing' },
        { status: 400 }
      );
    }
    
    // 발전소 존재 확인
    const checkStmt = db.prepare('SELECT id FROM power_plants WHERE id = ?');
    const existing = checkStmt.get(id);
    
    if (!existing) {
      return NextResponse.json(
        { error: 'Power plant not found' },
        { status: 404 }
      );
    }
    
    const stmt = db.prepare(`
      UPDATE power_plants
      SET plant_name = ?, plant_type = ?, capacity_kw = ?, location = ?,
          license_number = ?, license_date = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(
      plant_name,
      plant_type,
      capacity_kw,
      location,
      license_number || null,
      license_date || null,
      status || 'active',
      id
    );
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating power plant:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const resolvedParams = params instanceof Promise ? await params : params;
    const id = parseInt(resolvedParams.id, 10);
    
    // 발전소 존재 확인
    const checkStmt = db.prepare('SELECT id FROM power_plants WHERE id = ?');
    const existing = checkStmt.get(id);
    
    if (!existing) {
      return NextResponse.json(
        { error: 'Power plant not found' },
        { status: 404 }
      );
    }
    
    // 계약과 연결되어 있는지 확인 (선택사항 - 필요시 추가)
    // const contractCheck = db.prepare('SELECT id FROM ppa_contracts WHERE generator_id IN (SELECT generator_id FROM power_plants WHERE id = ?)');
    // const hasContracts = contractCheck.get(id);
    // if (hasContracts) {
    //   return NextResponse.json(
    //     { error: 'Cannot delete power plant with active contracts' },
    //     { status: 400 }
    //   );
    // }
    
    const stmt = db.prepare('DELETE FROM power_plants WHERE id = ?');
    stmt.run(id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting power plant:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

