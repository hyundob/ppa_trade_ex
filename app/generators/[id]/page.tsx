'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface Generator {
  id: number;
  company_name: string;
  business_number: string;
  representative_name: string;
  address: string;
  phone: string;
  email: string;
}

interface PowerPlant {
  id: number;
  plant_name: string;
  plant_type: string;
  capacity_kw: number;
  location: string;
  license_number: string | null;
  license_date: string | null;
  status: string;
}

export default function GeneratorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [generator, setGenerator] = useState<Generator | null>(null);
  const [plants, setPlants] = useState<PowerPlant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPlantForm, setShowPlantForm] = useState(false);
  const [editingPlant, setEditingPlant] = useState<PowerPlant | null>(null);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [bulkUploadFile, setBulkUploadFile] = useState<File | null>(null);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [plantFormData, setPlantFormData] = useState({
    plant_name: '',
    plant_type: '',
    capacity_kw: '',
    location: '',
    license_number: '',
    license_date: '',
    status: 'active',
  });

  useEffect(() => {
    if (params.id) {
      fetchGenerator();
    }
  }, [params.id]);

  const fetchGenerator = async () => {
    try {
      const res = await fetch(`/api/generators/${params.id}`, {
        credentials: 'include',
      });
      
      if (!res.ok) {
        if (res.status === 404) {
          setGenerator(null);
          setPlants([]);
          setLoading(false);
          return;
        }
        throw new Error(`Failed to fetch: ${res.status}`);
      }
      
      const data = await res.json();
      
      if (!data.generator) {
        setGenerator(null);
        setPlants([]);
        setLoading(false);
        return;
      }
      
      setGenerator(data.generator);
      setPlants(data.plants || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching generator:', error);
      setGenerator(null);
      setPlants([]);
      setLoading(false);
    }
  };

  const handlePlantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingPlant 
        ? `/api/power-plants/${editingPlant.id}`
        : '/api/power-plants';
      const method = editingPlant ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...plantFormData,
          generator_id: params.id,
          capacity_kw: parseFloat(plantFormData.capacity_kw),
        }),
      });

      if (res.ok) {
        setShowPlantForm(false);
        setEditingPlant(null);
        setPlantFormData({
          plant_name: '',
          plant_type: '',
          capacity_kw: '',
          location: '',
          license_number: '',
          license_date: '',
          status: 'active',
        });
        fetchGenerator();
        alert(editingPlant ? '수정되었습니다.' : '등록되었습니다.');
      } else {
        const data = await res.json();
        alert(data.error || '처리에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error saving power plant:', error);
      alert('처리 중 오류가 발생했습니다.');
    }
  };

  const handleEdit = (plant: PowerPlant) => {
    setEditingPlant(plant);
    setPlantFormData({
      plant_name: plant.plant_name,
      plant_type: plant.plant_type,
      capacity_kw: plant.capacity_kw.toString(),
      location: plant.location,
      license_number: plant.license_number || '',
      license_date: plant.license_date || '',
      status: plant.status,
    });
    setShowPlantForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('정말로 이 발전소를 삭제하시겠습니까?')) {
      return;
    }

    try {
      const res = await fetch(`/api/power-plants/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (res.ok) {
        alert('삭제되었습니다.');
        fetchGenerator();
      } else {
        const data = await res.json();
        alert(data.error || '삭제에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error deleting power plant:', error);
      alert('삭제 중 오류가 발생했습니다.');
    }
  };

  const handleDownloadTemplate = () => {
    // CSV 템플릿 생성
    const headers = ['plant_name', 'plant_type', 'capacity_kw', 'location', 'license_number', 'license_date'];
    const exampleData = [
      ['태양광발전소1', 'solar', '1000', '서울시 강남구', 'LIC-001', '2024-01-01'],
      ['풍력발전소1', 'wind', '2000', '경기도 수원시', 'LIC-002', '2024-02-01'],
      ['수력발전소1', 'hydro', '5000', '강원도 춘천시', 'LIC-003', '2024-03-01'],
    ];
    
    const csvContent = [
      headers.join(','),
      ...exampleData.map(row => row.join(','))
    ].join('\n');
    
    // BOM 추가 (한글 깨짐 방지)
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '발전소_일괄등록_템플릿.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkUploadFile) {
      alert('파일을 선택해주세요.');
      return;
    }

    try {
      const text = await bulkUploadFile.text();
      const lines = text.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        alert('CSV 파일 형식이 올바르지 않습니다. 헤더와 최소 1개의 데이터 행이 필요합니다.');
        return;
      }

      // CSV 파싱 (간단한 버전)
      const headers = lines[0].split(',').map(h => h.trim());
      const plants = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        const plant: any = {};
        
        headers.forEach((header, index) => {
          plant[header] = values[index] || '';
        });

        // generator_id는 현재 페이지의 generator_id로 설정
        plant.generator_id = params.id;
        plants.push(plant);
      }

      const res = await fetch('/api/power-plants/bulk-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ plants }),
      });

      const data = await res.json();

      if (res.ok) {
        setUploadResult(data);
        setBulkUploadFile(null);
        fetchGenerator();
        
        if (data.invalid > 0) {
          alert(`업로드 완료: ${data.inserted}개 등록, ${data.invalid}개 오류`);
        } else {
          alert(`업로드 완료: ${data.inserted}개 등록되었습니다.`);
        }
      } else {
        alert(data.error || '업로드에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('파일 업로드 중 오류가 발생했습니다.');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!generator) {
    return <div>발전사업자를 찾을 수 없습니다.</div>;
  }

  return (
    <div>
      <div className="mb-8">
        <Link href="/generators" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
          ← 목록으로
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">{generator.company_name}</h1>
      </div>

      <div className="bg-white shadow rounded-lg p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">기본 정보</h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-gray-500">사업자등록번호</dt>
            <dd className="mt-1 text-sm text-gray-900">{generator.business_number}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">대표자명</dt>
            <dd className="mt-1 text-sm text-gray-900">{generator.representative_name}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">주소</dt>
            <dd className="mt-1 text-sm text-gray-900">{generator.address}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">전화번호</dt>
            <dd className="mt-1 text-sm text-gray-900">{generator.phone}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">이메일</dt>
            <dd className="mt-1 text-sm text-gray-900">{generator.email}</dd>
          </div>
        </dl>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">발전소 정보</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setShowBulkUpload(!showBulkUpload)}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
            >
              {showBulkUpload ? '취소' : '일괄 업로드'}
            </button>
            <button
              onClick={() => {
                setShowPlantForm(!showPlantForm);
                setEditingPlant(null);
                setPlantFormData({
                  plant_name: '',
                  plant_type: '',
                  capacity_kw: '',
                  location: '',
                  license_number: '',
                  license_date: '',
                  status: 'active',
                });
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
            >
              {showPlantForm ? '취소' : '발전소 추가'}
            </button>
          </div>
        </div>

        {showBulkUpload && (
          <form onSubmit={handleBulkUpload} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  CSV 파일 업로드
                </label>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="text-sm text-blue-600 hover:text-blue-800 underline"
                >
                  📥 CSV 템플릿 다운로드
                </button>
              </div>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setBulkUploadFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <p className="mt-2 text-xs text-gray-500">
                CSV 형식: plant_name,plant_type,capacity_kw,location,license_number,license_date<br/>
                발전소 유형: solar(태양광), wind(풍력), hydro(수력), biomass(바이오매스), other(기타)<br/>
                예: 태양광발전소1,solar,1000,서울시 강남구,LIC-001,2024-01-01
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                업로드
              </button>
            </div>
            {uploadResult && uploadResult.invalid > 0 && (
              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
                <h4 className="font-semibold text-yellow-800 mb-2">검증 결과:</h4>
                <div className="max-h-40 overflow-y-auto text-sm">
                  {uploadResult.validationResults
                    .filter((r: any) => r.errors.length > 0 || r.isDuplicate)
                    .map((r: any) => (
                      <div key={r.row} className="mb-2">
                        <span className="font-medium">행 {r.row}:</span>
                        <ul className="list-disc list-inside ml-2">
                          {r.errors.map((err: string, idx: number) => (
                            <li key={idx} className="text-yellow-700">{err}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </form>
        )}

        {showPlantForm && (
          <form onSubmit={handlePlantSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">발전소명</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={plantFormData.plant_name}
                  onChange={(e) => setPlantFormData({ ...plantFormData, plant_name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">발전소 유형</label>
                <select
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={plantFormData.plant_type}
                  onChange={(e) => setPlantFormData({ ...plantFormData, plant_type: e.target.value })}
                >
                  <option value="">선택하세요</option>
                  <option value="solar">태양광</option>
                  <option value="wind">풍력</option>
                  <option value="hydro">수력</option>
                  <option value="biomass">바이오매스</option>
                  <option value="other">기타</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">발전용량 (kW)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={plantFormData.capacity_kw}
                  onChange={(e) => setPlantFormData({ ...plantFormData, capacity_kw: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">위치</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={plantFormData.location}
                  onChange={(e) => setPlantFormData({ ...plantFormData, location: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">허가번호</label>
                <input
                  type="text"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={plantFormData.license_number}
                  onChange={(e) => setPlantFormData({ ...plantFormData, license_number: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">허가일</label>
                <input
                  type="date"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={plantFormData.license_date}
                  onChange={(e) => setPlantFormData({ ...plantFormData, license_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">상태</label>
                <select
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={plantFormData.status}
                  onChange={(e) => setPlantFormData({ ...plantFormData, status: e.target.value })}
                >
                  <option value="active">활성</option>
                  <option value="inactive">비활성</option>
                  <option value="maintenance">점검중</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                {editingPlant ? '수정' : '등록'}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  발전소명
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  유형
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  발전용량 (kW)
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  위치
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  허가번호
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  상태
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  관리
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {plants.map((plant) => (
                <tr key={plant.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {plant.plant_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {plant.plant_type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {plant.capacity_kw.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {plant.location}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {plant.license_number || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      plant.status === 'active' ? 'bg-green-100 text-green-800' : 
                      plant.status === 'maintenance' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {plant.status === 'active' ? '활성' : 
                       plant.status === 'maintenance' ? '점검중' : '비활성'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(plant)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        수정
                      </button>
                      <button
                        onClick={() => handleDelete(plant.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        삭제
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {plants.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              등록된 발전소가 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

