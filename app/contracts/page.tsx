'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Contract {
  id: number;
  contract_number: string;
  contract_name: string;
  generator_name: string;
  buyer_name: string;
  start_date: string;
  end_date: string;
  contract_capacity_kw: number;
  unit_price_krw: number;
  status: string;
}

export default function ContractsPage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [generators, setGenerators] = useState<any[]>([]);
  const [buyers, setBuyers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    contract_number: '',
    generator_id: '',
    buyer_id: '',
    contract_name: '',
    start_date: '',
    end_date: '',
    contract_capacity_kw: '',
    unit_price_krw: '',
  });

  useEffect(() => {
    fetchContracts();
    fetchGenerators();
    fetchBuyers();
  }, []);

  const fetchContracts = async () => {
    try {
      const res = await fetch('/api/contracts');
      const data = await res.json();
      setContracts(data.contracts || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching contracts:', error);
      setLoading(false);
    }
  };

  const fetchGenerators = async () => {
    try {
      const res = await fetch('/api/generators');
      const data = await res.json();
      setGenerators(data.generators || []);
    } catch (error) {
      console.error('Error fetching generators:', error);
    }
  };

  const fetchBuyers = async () => {
    try {
      const res = await fetch('/api/buyers');
      const data = await res.json();
      setBuyers(data.buyers || []);
    } catch (error) {
      console.error('Error fetching buyers:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          generator_id: parseInt(formData.generator_id),
          buyer_id: parseInt(formData.buyer_id),
          contract_capacity_kw: parseFloat(formData.contract_capacity_kw),
          unit_price_krw: parseFloat(formData.unit_price_krw),
        }),
      });

      if (res.ok) {
        setShowForm(false);
        setFormData({
          contract_number: '',
          generator_id: '',
          buyer_id: '',
          contract_name: '',
          start_date: '',
          end_date: '',
          contract_capacity_kw: '',
          unit_price_krw: '',
        });
        fetchContracts();
      } else {
        const data = await res.json();
        alert(data.error || '등록에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error creating contract:', error);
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
          <h1 className="text-3xl font-bold text-gray-900">PPA 계약서 관리</h1>
          <p className="mt-2 text-sm text-gray-600">체결된 PPA 계약서를 등록하고 관리합니다</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          {showForm ? '취소' : '신규 계약 등록'}
        </button>
      </div>

      {showForm && (
        <div className="mb-8 bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">계약서 등록</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">계약번호</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.contract_number}
                  onChange={(e) => setFormData({ ...formData, contract_number: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">계약명</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.contract_name}
                  onChange={(e) => setFormData({ ...formData, contract_name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">발전사업자</label>
                <select
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.generator_id}
                  onChange={(e) => setFormData({ ...formData, generator_id: e.target.value })}
                >
                  <option value="">선택하세요</option>
                  {generators.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.company_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">수요기업</label>
                <select
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.buyer_id}
                  onChange={(e) => setFormData({ ...formData, buyer_id: e.target.value })}
                >
                  <option value="">선택하세요</option>
                  {buyers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.company_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">계약 시작일</label>
                <input
                  type="date"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">계약 종료일</label>
                <input
                  type="date"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">계약 용량 (kW)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.contract_capacity_kw}
                  onChange={(e) => setFormData({ ...formData, contract_capacity_kw: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">단가 (원/kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.unit_price_krw}
                  onChange={(e) => setFormData({ ...formData, unit_price_krw: e.target.value })}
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
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">계약번호</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">계약명</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">발전사업자</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">수요기업</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">계약기간</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">용량 (kW)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">단가 (원/kWh)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">상태</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {contracts.map((contract) => (
                <tr key={contract.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <Link href={`/contracts/${contract.id}`} className="text-blue-600 hover:text-blue-800">
                      {contract.contract_number}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{contract.contract_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{contract.generator_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{contract.buyer_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {contract.start_date} ~ {contract.end_date}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {contract.contract_capacity_kw.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {contract.unit_price_krw.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      contract.status === 'active' ? 'bg-green-100 text-green-800' :
                      contract.status === 'expired' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {contract.status === 'active' ? '활성' : contract.status === 'expired' ? '만료' : '종료'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {contracts.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              등록된 계약이 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

