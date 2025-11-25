'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface Buyer {
  id: number;
  company_name: string;
  business_number: string;
  representative_name: string;
  address: string;
  phone: string;
  email: string;
  annual_consumption_kwh: number | null;
  re100_target_year: number | null;
  re100_target_percentage: number | null;
  re100_current_percentage: number | null;
}

interface PowerConsumption {
  id: number;
  year: number;
  month: number;
  consumption_kwh: number;
}

interface RE100Achievement {
  id: number;
  year: number;
  renewable_energy_kwh: number;
  total_consumption_kwh: number;
  achievement_percentage: number;
}

export default function BuyerDetailPage() {
  const params = useParams();
  const [buyer, setBuyer] = useState<Buyer | null>(null);
  const [consumption, setConsumption] = useState<PowerConsumption[]>([]);
  const [achievements, setAchievements] = useState<RE100Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConsumptionForm, setShowConsumptionForm] = useState(false);
  const [showAchievementForm, setShowAchievementForm] = useState(false);
  const [consumptionFormData, setConsumptionFormData] = useState({
    year: new Date().getFullYear().toString(),
    month: (new Date().getMonth() + 1).toString(),
    consumption_kwh: '',
  });
  const [achievementFormData, setAchievementFormData] = useState({
    year: new Date().getFullYear().toString(),
    renewable_energy_kwh: '',
    total_consumption_kwh: '',
  });

  useEffect(() => {
    if (params.id) {
      fetchBuyer();
    }
  }, [params.id]);

  const fetchBuyer = async () => {
    try {
      const res = await fetch(`/api/buyers/${params.id}`);
      const data = await res.json();
      setBuyer(data.buyer);
      setConsumption(data.consumption || []);
      setAchievements(data.achievements || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching buyer:', error);
      setLoading(false);
    }
  };

  const handleConsumptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/power-consumption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...consumptionFormData,
          buyer_id: params.id,
          consumption_kwh: parseFloat(consumptionFormData.consumption_kwh),
        }),
      });

      if (res.ok) {
        setShowConsumptionForm(false);
        setConsumptionFormData({
          year: new Date().getFullYear().toString(),
          month: (new Date().getMonth() + 1).toString(),
          consumption_kwh: '',
        });
        fetchBuyer();
      } else {
        const data = await res.json();
        alert(data.error || '등록에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error saving consumption:', error);
      alert('등록 중 오류가 발생했습니다.');
    }
  };

  const handleAchievementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/re100-achievements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...achievementFormData,
          buyer_id: params.id,
          renewable_energy_kwh: parseFloat(achievementFormData.renewable_energy_kwh),
          total_consumption_kwh: parseFloat(achievementFormData.total_consumption_kwh),
        }),
      });

      if (res.ok) {
        setShowAchievementForm(false);
        setAchievementFormData({
          year: new Date().getFullYear().toString(),
          renewable_energy_kwh: '',
          total_consumption_kwh: '',
        });
        fetchBuyer();
      } else {
        const data = await res.json();
        alert(data.error || '등록에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error saving achievement:', error);
      alert('등록 중 오류가 발생했습니다.');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!buyer) {
    return <div>수요기업을 찾을 수 없습니다.</div>;
  }

  return (
    <div>
      <div className="mb-8">
        <Link href="/buyers" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
          ← 목록으로
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">{buyer.company_name}</h1>
      </div>

      <div className="bg-white shadow rounded-lg p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">기본 정보</h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-gray-500">사업자등록번호</dt>
            <dd className="mt-1 text-sm text-gray-900">{buyer.business_number}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">대표자명</dt>
            <dd className="mt-1 text-sm text-gray-900">{buyer.representative_name}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">주소</dt>
            <dd className="mt-1 text-sm text-gray-900">{buyer.address}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">전화번호</dt>
            <dd className="mt-1 text-sm text-gray-900">{buyer.phone}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">이메일</dt>
            <dd className="mt-1 text-sm text-gray-900">{buyer.email}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">연간 전력 사용량</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {buyer.annual_consumption_kwh ? `${buyer.annual_consumption_kwh.toLocaleString()} kWh` : '-'}
            </dd>
          </div>
          {buyer.re100_target_year && (
            <>
              <div>
                <dt className="text-sm font-medium text-gray-500">RE100 목표 연도</dt>
                <dd className="mt-1 text-sm text-gray-900">{buyer.re100_target_year}년</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">RE100 목표 비율</dt>
                <dd className="mt-1 text-sm text-gray-900">{buyer.re100_target_percentage}%</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">RE100 현재 달성률</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {buyer.re100_current_percentage || 0}%
                  {buyer.re100_target_percentage && buyer.re100_current_percentage && (
                    <span className={`ml-2 ${buyer.re100_current_percentage >= buyer.re100_target_percentage ? 'text-green-600' : 'text-red-600'}`}>
                      ({buyer.re100_current_percentage >= buyer.re100_target_percentage ? '목표 달성' : '목표 미달'})
                    </span>
                  )}
                </dd>
              </div>
            </>
          )}
        </dl>
      </div>

      <div className="bg-white shadow rounded-lg p-6 mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">전력 사용량 정보</h2>
          <button
            onClick={() => setShowConsumptionForm(!showConsumptionForm)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
          >
            {showConsumptionForm ? '취소' : '사용량 추가'}
          </button>
        </div>

        {showConsumptionForm && (
          <form onSubmit={handleConsumptionSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">연도</label>
                <input
                  type="number"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={consumptionFormData.year}
                  onChange={(e) => setConsumptionFormData({ ...consumptionFormData, year: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">월</label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={consumptionFormData.month}
                  onChange={(e) => setConsumptionFormData({ ...consumptionFormData, month: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">사용량 (kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={consumptionFormData.consumption_kwh}
                  onChange={(e) => setConsumptionFormData({ ...consumptionFormData, consumption_kwh: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                등록
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">연도</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">월</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">사용량 (kWh)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {consumption.map((c) => (
                <tr key={c.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{c.year}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{c.month}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {c.consumption_kwh.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {consumption.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              등록된 사용량 정보가 없습니다.
            </div>
          )}
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">RE100 달성 현황</h2>
          <button
            onClick={() => setShowAchievementForm(!showAchievementForm)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
          >
            {showAchievementForm ? '취소' : '달성 현황 추가'}
          </button>
        </div>

        {showAchievementForm && (
          <form onSubmit={handleAchievementSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">연도</label>
                <input
                  type="number"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={achievementFormData.year}
                  onChange={(e) => setAchievementFormData({ ...achievementFormData, year: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">재생에너지 사용량 (kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={achievementFormData.renewable_energy_kwh}
                  onChange={(e) => setAchievementFormData({ ...achievementFormData, renewable_energy_kwh: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">총 전력 사용량 (kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={achievementFormData.total_consumption_kwh}
                  onChange={(e) => setAchievementFormData({ ...achievementFormData, total_consumption_kwh: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                등록
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">연도</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">재생에너지 사용량 (kWh)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">총 사용량 (kWh)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">달성률 (%)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {achievements.map((a) => (
                <tr key={a.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{a.year}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {a.renewable_energy_kwh.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {a.total_consumption_kwh.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className={`font-semibold ${
                      a.achievement_percentage >= 100 ? 'text-green-600' : 'text-blue-600'
                    }`}>
                      {a.achievement_percentage.toFixed(2)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {achievements.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              등록된 달성 현황이 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

