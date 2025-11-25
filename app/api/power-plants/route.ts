import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const generatorId = req.nextUrl.searchParams.get('generator_id');
    
    let stmt;
    let plants;
    
    if (generatorId) {
      stmt = db.prepare('SELECT * FROM power_plants WHERE generator_id = ? ORDER BY created_at DESC');
      plants = stmt.all(parseInt(generatorId, 10));
    } else {
      stmt = db.prepare('SELECT * FROM power_plants ORDER BY created_at DESC');
      plants = stmt.all();
    }
    
    return NextResponse.json({ plants });
  } catch (error) {
    console.error('Error fetching power plants:', error);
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
      generator_id,
      plant_name,
      plant_type,
      capacity_kw,
      location,
      license_number,
      license_date,
    } = data;
    
    if (!generator_id || !plant_name || !plant_type || !capacity_kw || !location) {
      return NextResponse.json(
        { error: 'Required fields are missing' },
        { status: 400 }
      );
    }
    
    const stmt = db.prepare(`
      INSERT INTO power_plants (generator_id, plant_name, plant_type, capacity_kw, location, license_number, license_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      generator_id,
      plant_name,
      plant_type,
      capacity_kw,
      location,
      license_number || null,
      license_date || null
    );
    
    return NextResponse.json({
      id: Number(result.lastInsertRowid),
      success: true,
    });
  } catch (error) {
    console.error('Error creating power plant:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

