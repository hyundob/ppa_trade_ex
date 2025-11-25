'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface DashboardStats {
  generatorCount: number;
  buyerCount: number;
  activeContractCount: number;
  expiringContractCount: number;
  totalCapacity: number;
  pendingSettlements: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then((res) => res.json())
      .then((data) => {
        setStats(data.stats);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching stats:', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  const statCards = [
    { label: '등록된 발전사업자', value: stats?.generatorCount || 0, color: 'blue' },
    { label: '등록된 RE100 수요기업', value: stats?.buyerCount || 0, color: 'green' },
    { label: '활성 계약', value: stats?.activeContractCount || 0, color: 'purple' },
    { label: '만료 예정 계약 (30일 이내)', value: stats?.expiringContractCount || 0, color: 'yellow' },
    { label: '총 발전용량 (kW)', value: stats?.totalCapacity?.toLocaleString() || 0, color: 'indigo' },
    { label: '정산 대기 건수', value: stats?.pendingSettlements || 0, color: 'red' },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">대시보드</h1>
        <p className="mt-2 text-sm text-gray-600">PPA 거래 플랫폼 현황을 한눈에 확인하세요</p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card, index) => (
          <div
            key={index}
            className="bg-white overflow-hidden shadow rounded-lg"
          >
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className={`w-8 h-8 rounded-full bg-${card.color}-100 flex items-center justify-center`}>
                    <span className={`text-${card.color}-600 text-sm font-bold`}>
                      {String(card.value).charAt(0)}
                    </span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {card.label}
                    </dt>
                    <dd className="text-lg font-semibold text-gray-900">
                      {card.value}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/generators"
          className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
        >
          <div className="p-5">
            <h3 className="text-lg font-medium text-gray-900">발전사업자 관리</h3>
            <p className="mt-2 text-sm text-gray-500">발전사업자 정보를 등록하고 관리합니다</p>
          </div>
        </Link>

        <Link
          href="/buyers"
          className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
        >
          <div className="p-5">
            <h3 className="text-lg font-medium text-gray-900">RE100 수요기업 관리</h3>
            <p className="mt-2 text-sm text-gray-500">수요기업 정보와 RE100 목표를 관리합니다</p>
          </div>
        </Link>

        <Link
          href="/contracts"
          className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
        >
          <div className="p-5">
            <h3 className="text-lg font-medium text-gray-900">PPA 계약서 관리</h3>
            <p className="mt-2 text-sm text-gray-500">체결된 계약서를 등록하고 관리합니다</p>
          </div>
        </Link>

        <Link
          href="/performance"
          className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
        >
          <div className="p-5">
            <h3 className="text-lg font-medium text-gray-900">계약 이행 모니터링</h3>
            <p className="mt-2 text-sm text-gray-500">계약 이행 현황을 모니터링합니다</p>
          </div>
        </Link>

        <Link
          href="/settlements"
          className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
        >
          <div className="p-5">
            <h3 className="text-lg font-medium text-gray-900">정산 관리</h3>
            <p className="mt-2 text-sm text-gray-500">월별 정산 내역을 관리합니다</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
