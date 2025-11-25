'use client';

import { useEffect, useState } from 'react';

interface Contract {
  id: number;
  contract_number: string;
  contract_name: string;
  generator_name: string;
  buyer_name: string;
  start_date: string;
  end_date: string;
  contract_capacity_kw: number;
}

interface Performance {
  id: number;
  contract_id: number;
  year: number;
  month: number;
  supplied_kwh: number;
  consumed_kwh: number;
  fulfillment_rate: number;
}

export default function PerformancePage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [selectedContract, setSelectedContract] = useState<string>('');
  const [performance, setPerformance] = useState<Performance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    contract_id: '',
    year: new Date().getFullYear().toString(),
    month: (new Date().getMonth() + 1).toString(),
    supplied_kwh: '',
    consumed_kwh: '',
  });

  useEffect(() => {
    fetchContracts();
  }, []);

  useEffect(() => {
    if (selectedContract) {
      fetchPerformance();
    }
  }, [selectedContract]);

  const fetchContracts = async () => {
    try {
      const res = await fetch('/api/contracts');
      const data = await res.json();
      const activeContracts = (data.contracts || []).filter((c: any) => c.status === 'active');
      setContracts(activeContracts);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching contracts:', error);
      setLoading(false);
    }
  };

  const fetchPerformance = async () => {
    try {
      const res = await fetch(`/api/performance?contract_id=${selectedContract}`);
      const data = await res.json();
      setPerformance(Array.isArray(data.performance) ? data.performance : []);
    } catch (error) {
      console.error('Error fetching performance:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/performance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          contract_id: parseInt(formData.contract_id),
          supplied_kwh: parseFloat(formData.supplied_kwh),
          consumed_kwh: parseFloat(formData.consumed_kwh),
        }),
      });

      if (res.ok) {
        setShowForm(false);
        setFormData({
          contract_id: '',
          year: new Date().getFullYear().toString(),
          month: (new Date().getMonth() + 1).toString(),
          supplied_kwh: '',
          consumed_kwh: '',
        });
        fetchPerformance();
      } else {
        const data = await res.json();
        alert(data.error || '등록에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error saving performance:', error);
      alert('등록 중 오류가 발생했습니다.');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  const selectedContractData = contracts.find(c => c.id.toString() === selectedContract);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">계약 이행 모니터링</h1>
        <p className="mt-2 text-sm text-gray-600">계약 이행 현황을 모니터링하고 관리합니다</p>
      </div>

      <div className="mb-6 bg-white shadow rounded-lg p-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          계약 선택
        </label>
        <select
          className="block w-full rounded-md border-gray-300 shadow-sm"
          value={selectedContract}
          onChange={(e) => setSelectedContract(e.target.value)}
        >
          <option value="">계약을 선택하세요</option>
          {contracts.map((contract) => (
            <option key={contract.id} value={contract.id}>
              {contract.contract_number} - {contract.contract_name} ({contract.generator_name} ↔ {contract.buyer_name})
            </option>
          ))}
        </select>
      </div>

      {selectedContractData && (
        <>
          <div className="mb-6 bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">계약 정보</h2>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">계약번호</dt>
                <dd className="mt-1 text-sm text-gray-900">{selectedContractData.contract_number}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">계약명</dt>
                <dd className="mt-1 text-sm text-gray-900">{selectedContractData.contract_name}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">계약기간</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {selectedContractData.start_date} ~ {selectedContractData.end_date}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">계약 용량</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {selectedContractData.contract_capacity_kw.toLocaleString()} kW
                </dd>
              </div>
            </dl>
          </div>

          <div className="mb-6 bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">이행 현황</h2>
              <button
                onClick={() => setShowForm(!showForm)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
              >
                {showForm ? '취소' : '이행 데이터 추가'}
              </button>
            </div>

            {showForm && (
              <form onSubmit={handleSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">연도</label>
                    <input
                      type="number"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: e.target.value })}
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
                      value={formData.month}
                      onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">공급량 (kWh)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                      value={formData.supplied_kwh}
                      onChange={(e) => setFormData({ ...formData, supplied_kwh: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">사용량 (kWh)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                      value={formData.consumed_kwh}
                      onChange={(e) => setFormData({ ...formData, consumed_kwh: e.target.value })}
                    />
                  </div>
                </div>
                <input type="hidden" value={selectedContract} />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    onClick={() => setFormData({ ...formData, contract_id: selectedContract })}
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
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">공급량 (kWh)</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">사용량 (kWh)</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">이행률 (%)</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {performance.map((p) => (
                    <tr key={p.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{p.year}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{p.month}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {p.supplied_kwh.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {p.consumed_kwh.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <span className={`font-semibold ${
                          p.fulfillment_rate >= 100 ? 'text-green-600' :
                          p.fulfillment_rate >= 80 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {p.fulfillment_rate.toFixed(2)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {performance.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  등록된 이행 데이터가 없습니다.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {!selectedContract && (
        <div className="bg-white shadow rounded-lg p-12 text-center">
          <p className="text-gray-500">계약을 선택하여 이행 현황을 확인하세요.</p>
        </div>
      )}
    </div>
  );
}

