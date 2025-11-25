'use client';

import { useEffect, useState } from 'react';

interface Contract {
  id: number;
  contract_number: string;
  contract_name: string;
  generator_name: string;
  buyer_name: string;
  unit_price_krw: number;
}

interface Settlement {
  id: number;
  contract_id: number;
  contract_number: string;
  contract_name: string;
  generator_name: string;
  buyer_name: string;
  year: number;
  month: number;
  supplied_kwh: number;
  unit_price_krw: number;
  total_amount_krw: number;
  payment_status: string;
  payment_date: string | null;
  due_date: string;
}

export default function SettlementsPage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [selectedContract, setSelectedContract] = useState<string>('');
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    contract_id: '',
    year: new Date().getFullYear().toString(),
    month: (new Date().getMonth() + 1).toString(),
    supplied_kwh: '',
    due_date: '',
  });

  useEffect(() => {
    fetchContracts();
  }, []);

  useEffect(() => {
    if (selectedContract) {
      fetchSettlements();
    } else {
      fetchAllSettlements();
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

  const fetchSettlements = async () => {
    try {
      const res = await fetch(`/api/settlements?contract_id=${selectedContract}`);
      const data = await res.json();
      setSettlements(Array.isArray(data.settlements) ? data.settlements : []);
    } catch (error) {
      console.error('Error fetching settlements:', error);
    }
  };

  const fetchAllSettlements = async () => {
    try {
      const res = await fetch('/api/settlements');
      const data = await res.json();
      setSettlements(Array.isArray(data.settlements) ? data.settlements : []);
    } catch (error) {
      console.error('Error fetching settlements:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedContractData = contracts.find(c => c.id.toString() === formData.contract_id);
    if (!selectedContractData) {
      alert('계약을 선택해주세요.');
      return;
    }

    try {
      const res = await fetch('/api/settlements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          contract_id: parseInt(formData.contract_id),
          supplied_kwh: parseFloat(formData.supplied_kwh),
          unit_price_krw: selectedContractData.unit_price_krw,
        }),
      });

      if (res.ok) {
        setShowForm(false);
        setFormData({
          contract_id: '',
          year: new Date().getFullYear().toString(),
          month: (new Date().getMonth() + 1).toString(),
          supplied_kwh: '',
          due_date: '',
        });
        if (selectedContract) {
          fetchSettlements();
        } else {
          fetchAllSettlements();
        }
      } else {
        const data = await res.json();
        alert(data.error || '등록에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error creating settlement:', error);
      alert('등록 중 오류가 발생했습니다.');
    }
  };

  const handlePaymentStatusUpdate = async (id: number, status: string) => {
    if (!confirm(`정산 상태를 "${status === 'paid' ? '완료' : '연체'}"로 변경하시겠습니까?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/settlements/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          payment_status: status,
          payment_date: status === 'paid' ? new Date().toISOString().split('T')[0] : null,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        // 성공 메시지 표시
        alert('정산 상태가 업데이트되었습니다.');
        
        // 데이터 새로고침
        if (selectedContract) {
          await fetchSettlements();
        } else {
          await fetchAllSettlements();
        }
      } else {
        alert(data.error || '업데이트에 실패했습니다.');
        console.error('Update failed:', data);
      }
    } catch (error) {
      console.error('Error updating payment status:', error);
      alert('업데이트 중 오류가 발생했습니다. 콘솔을 확인해주세요.');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  const selectedContractData = contracts.find(c => c.id.toString() === selectedContract);
  const totalPending = settlements
    .filter(s => s.payment_status === 'pending')
    .reduce((sum, s) => sum + s.total_amount_krw, 0);
  const totalOverdue = settlements
    .filter(s => s.payment_status === 'overdue')
    .reduce((sum, s) => sum + s.total_amount_krw, 0);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">정산 관리</h1>
        <p className="mt-2 text-sm text-gray-600">월별 정산 내역을 관리합니다</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-sm font-medium text-gray-500">정산 대기</h3>
          <p className="mt-2 text-2xl font-semibold text-gray-900">
            {settlements.filter(s => s.payment_status === 'pending').length}건
          </p>
          <p className="mt-1 text-sm text-gray-600">
            {totalPending.toLocaleString()}원
          </p>
        </div>
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-sm font-medium text-gray-500">연체</h3>
          <p className="mt-2 text-2xl font-semibold text-red-600">
            {settlements.filter(s => s.payment_status === 'overdue').length}건
          </p>
          <p className="mt-1 text-sm text-gray-600">
            {totalOverdue.toLocaleString()}원
          </p>
        </div>
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-sm font-medium text-gray-500">완료</h3>
          <p className="mt-2 text-2xl font-semibold text-green-600">
            {settlements.filter(s => s.payment_status === 'paid').length}건
          </p>
        </div>
      </div>

      <div className="mb-6 bg-white shadow rounded-lg p-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          계약 선택 (전체 보기: 선택 안함)
        </label>
        <select
          className="block w-full rounded-md border-gray-300 shadow-sm"
          value={selectedContract}
          onChange={(e) => setSelectedContract(e.target.value)}
        >
          <option value="">전체</option>
          {contracts.map((contract) => (
            <option key={contract.id} value={contract.id}>
              {contract.contract_number} - {contract.contract_name}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-6 bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">정산 내역</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
          >
            {showForm ? '취소' : '정산 등록'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">계약</label>
                <select
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.contract_id}
                  onChange={(e) => setFormData({ ...formData, contract_id: e.target.value })}
                >
                  <option value="">선택하세요</option>
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contract_number} - {c.contract_name}
                    </option>
                  ))}
                </select>
              </div>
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
                <label className="block text-sm font-medium text-gray-700">납기일</label>
                <input
                  type="date"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">계약번호</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">연도/월</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">공급량 (kWh)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">단가 (원/kWh)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">정산금액 (원)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">납기일</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">상태</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">관리</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {settlements.map((s) => (
                <tr key={s.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {s.contract_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {s.year}/{s.month}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {s.supplied_kwh.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {s.unit_price_krw.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                    {s.total_amount_krw.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {s.due_date}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      s.payment_status === 'paid' ? 'bg-green-100 text-green-800' :
                      s.payment_status === 'overdue' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {s.payment_status === 'paid' ? '완료' :
                       s.payment_status === 'overdue' ? '연체' : '대기'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {s.payment_status !== 'paid' && (
                      <button
                        onClick={() => handlePaymentStatusUpdate(s.id, 'paid')}
                        className="text-blue-600 hover:text-blue-800 mr-2"
                      >
                        완료 처리
                      </button>
                    )}
                    {s.payment_status === 'pending' && (
                      <button
                        onClick={() => handlePaymentStatusUpdate(s.id, 'overdue')}
                        className="text-red-600 hover:text-red-800"
                      >
                        연체 처리
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {settlements.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              등록된 정산 내역이 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

