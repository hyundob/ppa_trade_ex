import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUserId } from '@/lib/api-helpers';

interface PlantData {
  generator_id: number;
  plant_name: string;
  plant_type: string;
  capacity_kw: number;
  location: string;
  license_number?: string;
  license_date?: string;
}

interface ValidationResult {
  row: number;
  data: PlantData;
  errors: string[];
  isDuplicate: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const { plants } = await req.json();
    
    if (!Array.isArray(plants) || plants.length === 0) {
      return NextResponse.json(
        { error: 'Invalid data format. Expected an array of plants.' },
        { status: 400 }
      );
    }
    
    const validationResults: ValidationResult[] = [];
    const validPlants: PlantData[] = [];
    const duplicateCheck = new Set<string>();
    
    // 데이터 검증 및 중복 체크
    for (let i = 0; i < plants.length; i++) {
      const plant = plants[i];
      const row = i + 1;
      const errors: string[] = [];
      
      // 필수 필드 검증
      if (!plant.generator_id) errors.push('발전사업자 ID가 필요합니다');
      if (!plant.plant_name || plant.plant_name.trim() === '') errors.push('발전소명이 필요합니다');
      if (!plant.plant_type) errors.push('발전소 유형이 필요합니다');
      if (!plant.capacity_kw || isNaN(parseFloat(plant.capacity_kw))) {
        errors.push('유효한 발전용량이 필요합니다');
      }
      if (!plant.location || plant.location.trim() === '') errors.push('위치가 필요합니다');
      
      // 발전사업자 존재 확인
      if (plant.generator_id) {
        const genCheck = db.prepare('SELECT id FROM generators WHERE id = ?');
        const generator = genCheck.get(plant.generator_id);
        if (!generator) {
          errors.push(`발전사업자 ID ${plant.generator_id}가 존재하지 않습니다`);
        }
      }
      
      // 발전소 유형 검증
      const validTypes = ['solar', 'wind', 'hydro', 'biomass', 'other'];
      if (plant.plant_type && !validTypes.includes(plant.plant_type)) {
        errors.push(`유효하지 않은 발전소 유형: ${plant.plant_type}`);
      }
      
      // 중복 체크 (발전소명 + 발전사업자 ID 조합)
      const duplicateKey = `${plant.generator_id}_${plant.plant_name?.trim()}`;
      let isDuplicate = false;
      
      if (duplicateCheck.has(duplicateKey)) {
        isDuplicate = true;
        errors.push('같은 파일 내 중복된 발전소입니다');
      } else {
        // 데이터베이스에서 중복 확인
        const dupCheck = db.prepare(`
          SELECT id FROM power_plants 
          WHERE generator_id = ? AND plant_name = ?
        `);
        const existing = dupCheck.get(plant.generator_id, plant.plant_name?.trim());
        if (existing) {
          isDuplicate = true;
          errors.push('이미 등록된 발전소입니다');
        }
      }
      
      if (!isDuplicate) {
        duplicateCheck.add(duplicateKey);
      }
      
      validationResults.push({
        row,
        data: plant,
        errors,
        isDuplicate,
      });
      
      // 에러가 없고 중복이 아닌 경우에만 추가
      if (errors.length === 0 && !isDuplicate) {
        validPlants.push({
          generator_id: parseInt(plant.generator_id),
          plant_name: plant.plant_name.trim(),
          plant_type: plant.plant_type,
          capacity_kw: parseFloat(plant.capacity_kw),
          location: plant.location.trim(),
          license_number: plant.license_number?.trim() || null,
          license_date: plant.license_date || null,
        });
      }
    }
    
    // 유효한 데이터만 일괄 삽입
    let insertedCount = 0;
    const insertStmt = db.prepare(`
      INSERT INTO power_plants (generator_id, plant_name, plant_type, capacity_kw, location, license_number, license_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const insertMany = db.transaction((plants: PlantData[]) => {
      for (const plant of plants) {
        insertStmt.run(
          plant.generator_id,
          plant.plant_name,
          plant.plant_type,
          plant.capacity_kw,
          plant.location,
          plant.license_number,
          plant.license_date
        );
      }
      return plants.length;
    });
    
    if (validPlants.length > 0) {
      insertedCount = insertMany(validPlants);
    }
    
    return NextResponse.json({
      success: true,
      total: plants.length,
      valid: validPlants.length,
      invalid: plants.length - validPlants.length,
      inserted: insertedCount,
      validationResults,
    });
  } catch (error) {
    console.error('Error bulk uploading power plants:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

