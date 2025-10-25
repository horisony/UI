import { useMemo, useState } from 'react';
import { Button, Divider, List, Tabs, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import copy from '../constants/copy.zh-CN.json';
import { designTokens } from '../constants/designTokens';
import type { ConversationTabKey } from '../types';

interface LeftSidebarProps {
  onNewConversation?: () => void;
  onSelectHistory?: (conversation: string) => void;
  activeTab?: ConversationTabKey;
  onTabChange?: (tab: ConversationTabKey) => void;
}

const { Title, Text } = Typography;

const sidebarStyle: React.CSSProperties = {
  width: 240,
  backgroundColor: designTokens.colors.gray[50],
  padding: 16,
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
  borderRight: `1px solid ${designTokens.colors.gray[200]}`,
  height: '100%',
};

const LeftSidebar: React.FC<LeftSidebarProps> = ({
  onNewConversation,
  onSelectHistory,
  activeTab: activeTabProp = 'daily',
  onTabChange,
}) => {
  const activeTab = activeTabProp;
  const historyConversations = copy.historyConversations as Partial<Record<ConversationTabKey, string[]>>;

  const tabItems = useMemo(
    () => [
      { key: 'daily' as ConversationTabKey, label: copy.navigation.tabs.dailyCreation },
      { key: 'commercial' as ConversationTabKey, label: copy.navigation.tabs.commercialCreation },
    ],
    [],
  );

  const [selectedConversations, setSelectedConversations] = useState<Record<ConversationTabKey, string | null>>({
    daily: historyConversations.daily?.[0] ?? null,
    commercial: historyConversations.commercial?.[0] ?? null,
  });

  const currentHistory = historyConversations[activeTab] ?? [];
  const activeConversation = selectedConversations[activeTab];

  return (
    <div style={sidebarStyle}>
      <Tabs
        activeKey={activeTab}
        onChange={(key) => onTabChange?.(key as ConversationTabKey)}
        items={tabItems}
        centered
        size="small"
        tabBarStyle={{ marginBottom: 16 }}
      />

      <Button
        type="primary"
        icon={<PlusOutlined />}
        block
        style={{ borderRadius: 999, height: 44 }}
        onClick={onNewConversation}
      >
        {copy.navigation.newConversation}
      </Button>

      <div style={{ flex: 1, minHeight: 0 }}>
        <Title level={5} style={{ marginBottom: 12 }}>
          {copy.navigation.historyConversations}
        </Title>
        <Divider style={{ margin: '8px 0' }} />
        <List
          dataSource={currentHistory}
          rowKey={(item) => item}
          split={false}
          style={{ height: '100%' }}
          renderItem={(item) => (
            <List.Item
              style={{
                paddingInline: 4,
                paddingBlock: 8,
                borderRadius: 8,
                cursor: 'pointer',
                transition: 'background-color 0.2s ease',
                backgroundColor:
                  item === activeConversation ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
                color: item === activeConversation ? designTokens.colors.primary : 'inherit',
              }}
              onClick={() => {
                setSelectedConversations((prev) => ({
                  ...prev,
                  [activeTab]: item,
                }));
                onSelectHistory?.(item);
              }}
              onMouseEnter={(event) => {
                if (item === activeConversation) return;
                event.currentTarget.style.backgroundColor = designTokens.colors.gray[100];
              }}
              onMouseLeave={(event) => {
                if (item === activeConversation) return;
                event.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <Text>{item}</Text>
            </List.Item>
          )}
        />
      </div>
    </div>
  );
};

export default LeftSidebar;
