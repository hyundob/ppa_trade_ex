'use client';

import { useEffect, useState } from 'react';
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

export default function BuyersPage() {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    company_name: '',
    business_number: '',
    representative_name: '',
    address: '',
    phone: '',
    email: '',
    annual_consumption_kwh: '',
    re100_target_year: '',
    re100_target_percentage: '',
    re100_current_percentage: '',
  });

  useEffect(() => {
    fetchBuyers();
  }, []);

  const fetchBuyers = async () => {
    try {
      const res = await fetch('/api/buyers');
      const data = await res.json();
      setBuyers(data.buyers || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching buyers:', error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/buyers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          annual_consumption_kwh: formData.annual_consumption_kwh ? parseFloat(formData.annual_consumption_kwh) : null,
          re100_target_year: formData.re100_target_year ? parseInt(formData.re100_target_year) : null,
          re100_target_percentage: formData.re100_target_percentage ? parseFloat(formData.re100_target_percentage) : null,
          re100_current_percentage: formData.re100_current_percentage ? parseFloat(formData.re100_current_percentage) : null,
        }),
      });

      if (res.ok) {
        setShowForm(false);
        setFormData({
          company_name: '',
          business_number: '',
          representative_name: '',
          address: '',
          phone: '',
          email: '',
          annual_consumption_kwh: '',
          re100_target_year: '',
          re100_target_percentage: '',
          re100_current_percentage: '',
        });
        fetchBuyers();
      } else {
        const data = await res.json();
        alert(data.error || '등록에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error creating buyer:', error);
      alert('등록 중 오류가 발생했습니다.');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">RE100 수요기업 관리</h1>
          <p className="mt-2 text-sm text-gray-600">RE100 수요기업 정보를 등록하고 관리합니다</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          {showForm ? '취소' : '신규 등록'}
        </button>
      </div>

      {showForm && (
        <div className="mb-8 bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">수요기업 등록</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">회사명</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.company_name}
                  onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">사업자등록번호</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.business_number}
                  onChange={(e) => setFormData({ ...formData, business_number: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">대표자명</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.representative_name}
                  onChange={(e) => setFormData({ ...formData, representative_name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">주소</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">전화번호</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">이메일</label>
                <input
                  type="email"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">연간 전력 사용량 (kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.annual_consumption_kwh}
                  onChange={(e) => setFormData({ ...formData, annual_consumption_kwh: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">RE100 목표 연도</label>
                <input
                  type="number"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.re100_target_year}
                  onChange={(e) => setFormData({ ...formData, re100_target_year: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">RE100 목표 비율 (%)</label>
                <input
                  type="number"
                  step="0.01"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.re100_target_percentage}
                  onChange={(e) => setFormData({ ...formData, re100_target_percentage: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">RE100 현재 달성률 (%)</label>
                <input
                  type="number"
                  step="0.01"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  value={formData.re100_current_percentage}
                  onChange={(e) => setFormData({ ...formData, re100_current_percentage: e.target.value })}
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
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {buyers.map((buyer) => (
            <li key={buyer.id}>
              <Link
                href={`/buyers/${buyer.id}`}
                className="block hover:bg-gray-50 px-4 py-4 sm:px-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                        <span className="text-green-600 font-semibold">
                          {buyer.company_name.charAt(0)}
                        </span>
                      </div>
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">
                        {buyer.company_name}
                      </div>
                      <div className="text-sm text-gray-500">
                        사업자등록번호: {buyer.business_number} | 대표: {buyer.representative_name}
                      </div>
                      {buyer.re100_target_percentage && (
                        <div className="text-sm text-green-600 mt-1">
                          RE100 목표: {buyer.re100_target_percentage}% (현재: {buyer.re100_current_percentage || 0}%)
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {buyer.email}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        {buyers.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            등록된 수요기업이 없습니다.
          </div>
        )}
      </div>
    </div>
  );
}

