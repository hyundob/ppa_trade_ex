import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

export async function GET(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const stmt = db.prepare('SELECT * FROM contract_templates ORDER BY created_at DESC');
    const templates = stmt.all();
    
    return NextResponse.json({ templates });
  } catch (error) {
    console.error('Error fetching templates:', error);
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
    const { template_name, template_file_path, description } = data;
    
    if (!template_name || !template_file_path) {
      return NextResponse.json(
        { error: 'Template name and file path are required' },
        { status: 400 }
      );
    }
    
    const stmt = db.prepare(`
      INSERT INTO contract_templates (template_name, template_file_path, description, created_by)
      VALUES (?, ?, ?, ?)
    `);
    
    const result = stmt.run(template_name, template_file_path, description || null, userId);
    
    return NextResponse.json({
      id: Number(result.lastInsertRowid),
      success: true,
    });
  } catch (error) {
    console.error('Error creating template:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

