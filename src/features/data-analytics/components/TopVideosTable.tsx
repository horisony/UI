import React, { useCallback, useMemo } from 'react';
import { Button, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import './AnalyticsTables.css';

type PlayTrend = 'up' | 'flat' | 'down';

interface VideoRecord {
  key: string;
  title: string;
  category: string;
  coverColor: string;
  publishDate: string;
  publishTime: string;
  sales: string;
  views: string;
  interactionRate: string;
  completionRate3s: string;
  completionRate5s: string;
  playTrend: PlayTrend;
}

const mockVideoData: VideoRecord[] = [
  {
    key: '1',
    title: '人生存在的意义',
    category: '科技数码',
    coverColor: '#d8dbe3',
    publishDate: '2025-09-05',
    publishTime: '10:00',
    sales: '1000w',
    views: '22.2w',
    interactionRate: '32.2%',
    completionRate3s: '30%',
    completionRate5s: '24%',
    playTrend: 'down',
  },
  {
    key: '2',
    title: '未来生活的答案',
    category: '生活方式',
    coverColor: '#f2d7d0',
    publishDate: '2025-09-04',
    publishTime: '19:30',
    sales: '862w',
    views: '18.6w',
    interactionRate: '29.4%',
    completionRate3s: '31%',
    completionRate5s: '25%',
    playTrend: 'flat',
  },
  {
    key: '3',
    title: '智能穿戴深度测评',
    category: '智能科技',
    coverColor: '#d6e8d8',
    publishDate: '2025-09-03',
    publishTime: '21:10',
    sales: '1120w',
    views: '25.7w',
    interactionRate: '35.8%',
    completionRate3s: '34%',
    completionRate5s: '28%',
    playTrend: 'up',
  },
  {
    key: '4',
    title: '懒人居家必备',
    category: '家居生活',
    coverColor: '#dcd9f4',
    publishDate: '2025-09-02',
    publishTime: '13:20',
    sales: '745w',
    views: '16.9w',
    interactionRate: '27.6%',
    completionRate3s: '29%',
    completionRate5s: '22%',
    playTrend: 'down',
  },
  {
    key: '5',
    title: '数码配件清单',
    category: '数码配件',
    coverColor: '#f4dada',
    publishDate: '2025-09-01',
    publishTime: '11:45',
    sales: '918w',
    views: '19.8w',
    interactionRate: '30.1%',
    completionRate3s: '32%',
    completionRate5s: '24%',
    playTrend: 'flat',
  },
];

interface TopVideosTableProps {
  onDataDetail?: (record: VideoRecord) => void;
}

const TopVideosTable: React.FC<TopVideosTableProps> = ({ onDataDetail }) => {
  const handleDataDetail = useCallback(
    (record: VideoRecord) => {
      // eslint-disable-next-line no-console
      console.log('查看视频数据详情:', record);
      onDataDetail?.(record);
    },
    [onDataDetail],
  );

  // Sparkline SVG generator
  const renderSparkline = (trend: PlayTrend) => {
    // Example: down, flat, up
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

  const columns = useMemo<ColumnsType<VideoRecord>>(
    () => [
      {
        title: '视频发布',
        dataIndex: 'title',
        key: 'title',
        width: 320,
        render: (_: unknown, record: VideoRecord) => (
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
        title: '视频销售额',
        dataIndex: 'sales',
        key: 'sales',
        align: 'right',
        render: (value: string) => <span className="analytics-metric-number">{value}</span>,
      },
      {
        title: '播放量',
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
        render: (_: unknown, record: VideoRecord) => (
          <Button type="primary" ghost size="small" onClick={() => handleDataDetail(record)}>
            数据详情
          </Button>
        ),
      },
    ],
    [handleDataDetail],
  );

  return (
    <div className="analytics-table">
      <Table
        rowKey="key"
        size="middle"
        columns={columns}
        dataSource={mockVideoData}
        pagination={false}
        scroll={{ x: 'max-content' }}
      />
    </div>
  );
};

export { TopVideosTable };
export type { VideoRecord };