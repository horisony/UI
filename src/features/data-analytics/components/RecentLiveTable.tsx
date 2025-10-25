import React, { useMemo } from 'react';
import { Button, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import './AnalyticsTables.css';

type PlayTrend = 'up' | 'down' | 'flat';

interface LiveRecord {
  key: string;
  title: string;
  publishDate: string;
  publishTime: string;
  category: string;
  sales: string;
  views: string;
  interactionRate: string;
  completionRate3s: string;
  completionRate5s: string;
  playTrend: PlayTrend;
}

const mockLiveData: LiveRecord[] = [
  {
    key: '1',
    title: '直播带货专场',
    publishDate: '2023-07-01',
    publishTime: '20:00',
    category: '直播',
    sales: '¥120,000',
    views: '80,000',
    interactionRate: '3.2%',
    completionRate3s: '65%',
    completionRate5s: '48%',
    playTrend: 'up',
  },
  {
    key: '2',
    title: '新品发布会',
    publishDate: '2023-06-28',
    publishTime: '19:30',
    category: '直播',
    sales: '¥98,000',
    views: '60,000',
    interactionRate: '2.8%',
    completionRate3s: '60%',
    completionRate5s: '45%',
    playTrend: 'down',
  },
];

const RecentLiveTable: React.FC = () => {
  const handleDataDetail = (record: LiveRecord) => {
    // TODO: Implement detail view
    // eslint-disable-next-line no-console
    console.log('Data detail:', record);
  };

  // Sparkline SVG generator
  const renderSparkline = (trend: PlayTrend) => {
    const points = {
      down: 'M6,8 L18,16 L30,20 L42,28 L54,30',
      flat: 'M6,24 L18,24 L30,24 L42,24 L54,24',
      up: 'M6,30 L18,24 L30,20 L42,14 L54,8',
    };
    const area = {
      down: 'M6,8 L18,16 L30,20 L42,28 L54,30 L54,32 L6,32 Z',
      flat: 'M6,24 L54,24 L54,32 L6,32 Z',
      up: 'M6,30 L18,24 L30,20 L42,14 L54,8 L54,32 L6,32 Z',
    };
    return (
      <svg className={`analytics-sparkline analytics-sparkline--${trend}`} width="72" height="32" viewBox="0 0 60 32">
        <path className="analytics-sparkline__area" d={area[trend]} />
        <path className="analytics-sparkline__line" d={points[trend]} />
      </svg>
    );
  };

  const columns = useMemo<ColumnsType<LiveRecord>>(
    () => [
      {
        title: '直播发布',
        dataIndex: 'title',
        key: 'title',
        width: 320,
        render: (_: unknown, record: LiveRecord) => (
          <div className="analytics-record">
            <div className="analytics-thumb" />
            <div className="analytics-record__meta">
              <div className="analytics-record__title">{record.title}</div>
              <div className="analytics-record__subline">
                <span className="analytics-record__time">{record.publishDate} {record.publishTime}</span>
                <span className="analytics-record__pill">{record.category}</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        title: '直播销售额',
        dataIndex: 'sales',
        key: 'sales',
        align: 'right',
        render: (value: string) => <span className="analytics-metric-number">{value}</span>,
      },
      {
        title: '观看人数',
        dataIndex: 'views',
        key: 'views',
        align: 'right',
        render: (value: string) => <span className="analytics-metric-number">{value}</span>,
      },
      {
        title: '互动率',
        dataIndex: 'interactionRate',
        key: 'interactionRate',
        align: 'right',
        render: (value: string) => <span className="analytics-metric-number">{value}</span>,
      },
      {
        title: '3s完播率',
        dataIndex: 'completionRate3s',
        key: 'completionRate3s',
        align: 'right',
        render: (value: string) => <span className="analytics-metric-number">{value}</span>,
      },
      {
        title: '5s完播率',
        dataIndex: 'completionRate5s',
        key: 'completionRate5s',
        align: 'right',
        render: (value: string) => <span className="analytics-metric-number">{value}</span>,
      },
      {
        title: '播放曲线',
        dataIndex: 'playTrend',
        key: 'playTrend',
        align: 'center',
        render: (trend: PlayTrend) => renderSparkline(trend),
      },
      {
        title: '操作',
        key: 'action',
        width: 120,
        align: 'center',
        render: (_: unknown, record: LiveRecord) => (
          <Button type="primary" ghost size="small" onClick={() => handleDataDetail(record)}>
            数据详情
          </Button>
        ),
      },
    ],
    [handleDataDetail],
  );

  return (
    <Table
      className="analytics-table"
      columns={columns}
      dataSource={mockLiveData}
      rowKey="key"
      pagination={false}
    />
  );
};

export { RecentLiveTable };