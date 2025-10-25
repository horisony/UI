import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, Col, List, Pagination, Row, Space, Tag, Typography } from 'antd';
import ContentInputPanel from '../components/ContentInputPanel';
import LeftSidebar from '../components/LeftSidebar';
import copy from '../constants/copy.zh-CN.json';
import { designTokens } from '../constants/designTokens';
import type { ChatMessage, ConversationTabKey } from '../types';

interface ContentOpsPageProps {
  onNavigateToSnippets?: () => void;
}

const { Text } = Typography;

const MOCK_RESPONSE = `这是为您生成的短视频文案示例：标题：AR 眼镜，带你看见未来开场：15 秒反转开头，引出痛点与场景卖点：轻、清晰、长续航；三点结构递进结尾：强召回+优惠口播+关注引导。`;

const SNIPPETS_PER_PAGE = 3;
const RECOMMENDATION_CARD_HEIGHT = 320;

const ContentOpsPage: React.FC<ContentOpsPageProps> = ({ onNavigateToSnippets }) => {
  const [activeTab, setActiveTab] = useState<ConversationTabKey>('daily');
  const [messagesByTab, setMessagesByTab] = useState<Record<ConversationTabKey, ChatMessage[]>>({
    daily: [],
    commercial: [],
  });
  const [generatingTab, setGeneratingTab] = useState<ConversationTabKey | null>(null);
  const [snippetPage, setSnippetPage] = useState(1);

  const currentMessages = messagesByTab[activeTab] ?? [];
  const hasMessages = currentMessages.length > 0;
  const isGenerating = generatingTab === activeTab;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const generatorTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamingMessageIdRef = useRef<string | null>(null);
  const streamingTabRef = useRef<ConversationTabKey | null>(null);

  const mentionDictionary = useMemo(() => {
    return new Set<string>([
      ...copy.fanFavorites,
      ...copy.hotTopics,
      ...copy.trends,
      ...copy.inspirationSnippets,
    ]);
  }, []);

  useEffect(() => {
    return () => {
      if (generatorTimerRef.current) {
        clearInterval(generatorTimerRef.current);
        generatorTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [activeTab, currentMessages.length]);

  const startMockStreaming = useCallback(() => {
    const targetId = streamingMessageIdRef.current;
    const targetTab = streamingTabRef.current;
    if (!targetId || !targetTab) return;

    if (generatorTimerRef.current) {
      clearInterval(generatorTimerRef.current);
    }

    let nextIndex = 0;
    setGeneratingTab(targetTab);

    generatorTimerRef.current = setInterval(() => {
      nextIndex += 1;
      const nextContent = MOCK_RESPONSE.slice(0, nextIndex);
      setMessagesByTab((prev) => ({
        ...prev,
        [targetTab]: (prev[targetTab] ?? []).map((message) =>
          message.id === targetId ? { ...message, content: nextContent } : message,
        ),
      }));

      if (nextIndex >= MOCK_RESPONSE.length) {
        if (generatorTimerRef.current) {
          clearInterval(generatorTimerRef.current);
          generatorTimerRef.current = null;
        }
        setGeneratingTab(null);
        if (targetTab === activeTab) {
          scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
        }
        streamingMessageIdRef.current = null;
        streamingTabRef.current = null;
      }
    }, 40);
  }, [activeTab]);

  const handleSendMessage = useCallback(
    (content: string) => {
      const now = new Date();
      const userMessage: ChatMessage = {
        id: `user-${now.getTime()}`,
        author: 'user',
        content,
        timestamp: now,
      };

      const aiMessage: ChatMessage = {
        id: `ai-${now.getTime() + 1}`,
        author: 'ai',
        content: '好的，请稍等，正在为您生成短视频文案...',
        timestamp: now,
      };

      streamingMessageIdRef.current = aiMessage.id;
      streamingTabRef.current = activeTab;
      setMessagesByTab((prev) => ({
        ...prev,
        [activeTab]: [...(prev[activeTab] ?? []), userMessage, aiMessage],
      }));
      setSnippetPage(1);
      startMockStreaming();
    },
    [activeTab, startMockStreaming],
  );

  const handleStopGeneration = useCallback(() => {
    if (generatorTimerRef.current) {
      clearInterval(generatorTimerRef.current);
      generatorTimerRef.current = null;
    }
    setGeneratingTab(null);
    streamingMessageIdRef.current = null;
    streamingTabRef.current = null;
  }, []);

  const handleNewConversation = useCallback(() => {
    handleStopGeneration();
    setMessagesByTab((prev) => ({
      ...prev,
      [activeTab]: [],
    }));
    setSnippetPage(1);
  }, [activeTab, handleStopGeneration]);

  const handleDragStart = (text: string, event: React.DragEvent<HTMLDivElement>) => {
    event.dataTransfer.setData('text/plain', text);
  };

  const renderMessageContent = (content: string) => {
    return content.split('\n').map((line, lineIndex) => {
      const parts: (string | ReactNode)[] = [];
      const mentionPattern = /@([^\s]+)/g;
      let lastIndex = 0;
      let match: RegExpExecArray | null = null;

      while ((match = mentionPattern.exec(line)) !== null) {
        if (match.index > lastIndex) {
          parts.push(line.slice(lastIndex, match.index));
        }
        const rawMention = match[1];
        const normalizedMention = rawMention.replace(/[，。！？,.!?]/g, '');
        if (mentionDictionary.has(normalizedMention) || mentionDictionary.has(rawMention)) {
          parts.push(
            <Tag color="blue" key={`${lineIndex}-${match.index}`}>
              @{normalizedMention}
            </Tag>,
          );
        } else {
          parts.push(`@${rawMention}`);
        }
        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < line.length) {
        parts.push(line.slice(lastIndex));
      }

      return (
        <Typography.Paragraph key={`line-${lineIndex}`} style={{ marginBottom: 0 }}>
          {parts}
        </Typography.Paragraph>
      );
    });
  };

  const snippetItems = useMemo(() => {
    const start = (snippetPage - 1) * SNIPPETS_PER_PAGE;
    return copy.inspirationSnippets.slice(start, start + SNIPPETS_PER_PAGE);
  }, [snippetPage]);

  const renderRecommendations = () => (
    <Row gutter={24}>
      <Col span={6}>
        <Card
          title={copy.sections.fanFavorites}
          bordered={false}
          bodyStyle={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, height: '100%', minHeight: 0 }}
          style={{ boxShadow: designTokens.shadows.lg, height: RECOMMENDATION_CARD_HEIGHT, display: 'flex', flexDirection: 'column' }}
        >
          <List
            dataSource={copy.fanFavorites}
            renderItem={(item, index) => (
              <List.Item
                key={`${item}-${index}`}
                draggable
                onDragStart={(event) => handleDragStart(item, event)}
                style={{ cursor: 'grab', borderRadius: 8, paddingInline: 12, transition: 'background-color 0.2s ease' }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.backgroundColor = 'rgba(37, 99, 235, 0.08)';
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Text>{item}</Text>
              </List.Item>
            )}
            style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: 0, paddingRight: 4 }}
          />
        </Card>
      </Col>
      <Col span={6}>
        <Card
          title={copy.sections.hotTopics}
          bordered={false}
          bodyStyle={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, height: '100%', minHeight: 0 }}
          style={{ boxShadow: designTokens.shadows.lg, height: RECOMMENDATION_CARD_HEIGHT, display: 'flex', flexDirection: 'column' }}
        >
          <List
            dataSource={copy.hotTopics}
            renderItem={(item, index) => (
              <List.Item
                key={`${item}-${index}`}
                draggable
                onDragStart={(event) => handleDragStart(item, event)}
                style={{ cursor: 'grab', borderRadius: 8, paddingInline: 12, transition: 'background-color 0.2s ease' }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.backgroundColor = 'rgba(37, 99, 235, 0.08)';
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Text>{item}</Text>
              </List.Item>
            )}
            style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: 0, paddingRight: 4 }}
          />
        </Card>
      </Col>
      <Col span={6}>
        <Card
          title={copy.sections.trends}
          bordered={false}
          bodyStyle={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, height: '100%', minHeight: 0 }}
          style={{ boxShadow: designTokens.shadows.lg, height: RECOMMENDATION_CARD_HEIGHT, display: 'flex', flexDirection: 'column' }}
        >
          <List
            dataSource={copy.trends}
            renderItem={(item, index) => (
              <List.Item
                key={`${item}-${index}`}
                draggable
                onDragStart={(event) => handleDragStart(item, event)}
                style={{ cursor: 'grab', borderRadius: 8, paddingInline: 12, transition: 'background-color 0.2s ease' }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.backgroundColor = 'rgba(37, 99, 235, 0.08)';
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Text>{item}</Text>
              </List.Item>
            )}
            style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: 0, paddingRight: 4 }}
          />
        </Card>
      </Col>
      <Col span={6}>
        <Card
          title={
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <Text strong>{copy.sections.inspirationSnippets}</Text>
              <Button type="link" onClick={() => onNavigateToSnippets?.()}>
                添加碎片
              </Button>
            </Space>
          }
          bordered={false}
          bodyStyle={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, height: '100%', minHeight: 0 }}
          style={{ boxShadow: designTokens.shadows.lg, height: RECOMMENDATION_CARD_HEIGHT, display: 'flex', flexDirection: 'column' }}
        >
          <List
            dataSource={snippetItems}
            renderItem={(item, index) => (
              <List.Item
                key={`${item}-${index}`}
                draggable
                onDragStart={(event) => handleDragStart(item, event)}
                style={{ cursor: 'grab', borderRadius: 8, paddingInline: 12, transition: 'background-color 0.2s ease' }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.backgroundColor = 'rgba(245, 158, 11, 0.16)';
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Text>{item}</Text>
              </List.Item>
            )}
            style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: 0, paddingRight: 4 }}
          />
          <Pagination
            simple
            size="small"
            current={snippetPage}
            total={copy.inspirationSnippets.length}
            pageSize={SNIPPETS_PER_PAGE}
            onChange={(page) => setSnippetPage(page)}
          />
        </Card>
      </Col>
    </Row>
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        backgroundColor: designTokens.colors.background,
      }}
    >
      <div
        style={{
          display: 'flex',
          flex: 1,
          overflowX: 'hidden',
          overflowY: 'auto',
        }}
      >
        <LeftSidebar
          onNewConversation={handleNewConversation}
          activeTab={activeTab}
          onTabChange={(tab) => {
            if (tab === activeTab) return;
            handleStopGeneration();
            setActiveTab(tab);
          }}
        />

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: hasMessages ? 16 : 24,
            padding: '24px 32px',
            minHeight: 0,
          }}
        >
          {hasMessages ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 24,
                  minHeight: 0,
                }}
              >
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    paddingBottom: 8,
                    minHeight: 0,
                  }}
                >
                  <div
                    ref={scrollRef}
                    style={{
                      width: '100%',
                      maxWidth: 960,
                      overflowY: 'auto',
                      padding: '16px 8px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 20,
                    }}
                  >
                    {currentMessages.map((message) => {
                      const isUser = message.author === 'user';
                      const maxWidth = isUser ? 420 : 840;
                      const paddingValue = isUser ? '12px 22px' : '16px 28px';

                      return (
                        <div
                          key={message.id}
                          style={{
                            display: 'flex',
                            justifyContent: isUser ? 'flex-end' : 'flex-start',
                            paddingLeft: isUser ? 24 : 0,
                            paddingRight: isUser ? 0 : 24,
                          }}
                        >
                          <div
                            style={{
                              backgroundColor: designTokens.colors.white,
                              color: designTokens.colors.gray[900],
                              borderRadius: 999,
                              padding: paddingValue,
                              boxShadow: '0 6px 24px rgba(15, 23, 42, 0.08)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                              width: 'fit-content',
                              maxWidth: `min(100%, ${maxWidth}px)`,
                              alignItems: 'stretch',
                              border: '1px solid rgba(148, 163, 184, 0.25)',
                            }}
                          >
                            <div
                              style={{
                                color: designTokens.colors.gray[900],
                                fontSize: 16,
                                lineHeight: 1.7,
                                fontWeight: 400,
                                wordBreak: 'break-word',
                                width: '100%',
                                textAlign: 'left',
                              }}
                            >
                              {renderMessageContent(message.content)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div style={{ width: '100%', maxWidth: 760, margin: '0 auto', paddingBottom: 24 }}>
                  <ContentInputPanel
                    onSendMessage={handleSendMessage}
                    isGenerating={isGenerating}
                    onStop={handleStopGeneration}
                  />
                </div>
              </div>
          ) : (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                  justifyContent: 'flex-start',
                padding: '0 0 32px',
                gap: 32,
                  overflowY: 'auto',
                minHeight: 0,
              }}
            >
              <div style={{ width: '100%', maxWidth: 760, margin: '0 auto' }}>
                <ContentInputPanel
                  onSendMessage={handleSendMessage}
                  isGenerating={isGenerating}
                  onStop={handleStopGeneration}
                />
              </div>
              <div style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}>{renderRecommendations()}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContentOpsPage;
