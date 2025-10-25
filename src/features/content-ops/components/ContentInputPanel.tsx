import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, Input, Space, Tabs, Tooltip, Typography } from 'antd';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import {
  ArrowUpOutlined,
  PaperClipOutlined,
  PictureOutlined,
  PauseOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';
import copy from '../constants/copy.zh-CN.json';
import { designTokens } from '../constants/designTokens';
import type { MentionCategory, MentionCategoryKey } from '../types';

interface ContentInputPanelProps {
  onSendMessage: (message: string) => void;
  isGenerating: boolean;
  onStop: () => void;
}

const { Text } = Typography;

const mentionCategories: MentionCategory[] = [
  {
    key: 'fanFavorites',
    label: copy.sections.fanFavorites,
    suggestions: copy.fanFavorites,
  },
  {
    key: 'hotTopics',
    label: copy.sections.hotTopics,
    suggestions: copy.hotTopics,
  },
  {
    key: 'trends',
    label: copy.sections.trends,
    suggestions: copy.trends,
  },
  {
    key: 'inspirationSnippets',
    label: copy.sections.inspirationSnippets,
    suggestions: copy.inspirationSnippets,
  },
];

const ContentInputPanel: React.FC<ContentInputPanelProps> = ({
  onSendMessage,
  isGenerating,
  onStop,
}) => {
  const textAreaRef = useRef<TextAreaRef>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const [message, setMessage] = useState('');
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionPosition, setMentionPosition] = useState({ top: 0, left: 0 });
  const [activeMentionTab, setActiveMentionTab] = useState<MentionCategoryKey>('fanFavorites');
  const [mentionQuery, setMentionQuery] = useState('');

  const mentionOptions = useMemo(() => {
    return new Map<MentionCategoryKey, string[]>(
      mentionCategories.map((category) => [category.key, category.suggestions]),
    );
  }, []);

  useEffect(() => {
    const listener = (event: MouseEvent) => {
      if (!showMentionDropdown) return;
      const dropdown = dropdownRef.current;
      const textarea = textAreaRef.current?.resizableTextArea?.textArea;
      if (dropdown && !dropdown.contains(event.target as Node) && textarea && !textarea.contains(event.target as Node)) {
        setShowMentionDropdown(false);
      }
    };
    window.addEventListener('mousedown', listener);
    return () => window.removeEventListener('mousedown', listener);
  }, [showMentionDropdown]);

  const handleSend = useCallback(() => {
    if (!message.trim()) return;
    onSendMessage(message.trim());
    setMessage('');
    setShowMentionDropdown(false);
  }, [message, onSendMessage]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value;
    const cursorPos = event.target.selectionStart ?? value.length;
    setMessage(value);

    const textBeforeCursor = value.slice(0, cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');

    if (lastAtIndex === -1) {
      setShowMentionDropdown(false);
      setMentionQuery('');
      return;
    }

    const query = textBeforeCursor.slice(lastAtIndex + 1);
    if (query.includes(' ') || query.includes('\n')) {
      setShowMentionDropdown(false);
      setMentionQuery('');
      return;
    }

    const textareaRect = event.target.getBoundingClientRect();
    setMentionQuery(query);
    setMentionPosition({
      top: textareaRect.bottom + 8,
      left: textareaRect.left,
    });
    setShowMentionDropdown(true);
  };

  const handleSelectMention = (mention: string) => {
    const textarea = textAreaRef.current?.resizableTextArea?.textArea;
    if (!textarea) return;

    const cursorPos = textarea.selectionStart ?? message.length;
    const textBeforeCursor = message.slice(0, cursorPos);
    const textAfterCursor = message.slice(cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');

    if (lastAtIndex === -1) return;

    const beforeMention = textBeforeCursor.slice(0, lastAtIndex);
    const newValue = `${beforeMention}@${mention} ${textAfterCursor}`;
    setMessage(newValue);
    setShowMentionDropdown(false);

    // 将光标定位到插入的提及之后，保持编辑体验顺滑
    requestAnimationFrame(() => {
      const nextCursorPos = beforeMention.length + mention.length + 2;
      textarea.focus();
      textarea.setSelectionRange(nextCursorPos, nextCursorPos);
    });
  };

  const handleDrop = (event: React.DragEvent<HTMLTextAreaElement>) => {
    event.preventDefault();
    const dragged = event.dataTransfer.getData('text/plain');
    if (!dragged) return;
    setMessage((prev) => `${prev}${prev ? '\n' : ''}@${dragged} `);
  };

  const filteredSuggestions = useMemo(() => {
    const source = mentionOptions.get(activeMentionTab) ?? [];
    if (!mentionQuery) return source;
    return source.filter((item) => item.includes(mentionQuery));
  }, [activeMentionTab, mentionOptions, mentionQuery]);

  const dropdown = showMentionDropdown ? (
    <Card
      ref={dropdownRef}
      size="small"
      style={{
        position: 'fixed',
        top: mentionPosition.top,
        left: mentionPosition.left,
        zIndex: 1000,
        width: 320,
        boxShadow: designTokens.shadows.xl,
      }}
      bodyStyle={{ padding: 0 }}
    >
      {/* 通过 Tabs 做多分类提示，便于按模块快速选择 */}
      <Tabs
        activeKey={activeMentionTab}
        onChange={(key) => setActiveMentionTab(key as MentionCategoryKey)}
        items={mentionCategories.map((category) => ({
          key: category.key,
          label: category.label,
          children: (
            <Space direction="vertical" style={{ width: '100%', padding: 12 }}>
              {filteredSuggestions.length === 0 && category.key === activeMentionTab ? (
                <Text type="secondary">暂无匹配内容</Text>
              ) : (
                (category.key === activeMentionTab ? filteredSuggestions : category.suggestions).map((suggestion) => (
                  <Card
                    key={suggestion}
                    size="small"
                    hoverable
                    style={{ margin: 0 }}
                    onMouseDown={(mouseEvent) => mouseEvent.preventDefault()}
                    onClick={() => handleSelectMention(suggestion)}
                  >
                    {suggestion}
                  </Card>
                ))
              )}
            </Space>
          ),
        }))}
      />
    </Card>
  ) : null;

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          backgroundColor: designTokens.colors.white,
          borderRadius: 20,
          border: `1px solid ${designTokens.colors.gray[200]}`,
          boxShadow: designTokens.shadows.sm,
          padding: '20px 24px 16px',
        }}
      >
        <Input.TextArea
          ref={textAreaRef}
          autoSize={{ minRows: 4, maxRows: 10 }}
          value={message}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onDrop={handleDrop}
          placeholder={copy.placeholders.messageInput}
          disabled={isGenerating}
          bordered={false}
          style={{
            fontSize: 16,
            lineHeight: 1.6,
            padding: 0,
            background: 'transparent',
            boxShadow: 'none',
          }}
        />

        <Space align="center" style={{ justifyContent: 'space-between', width: '100%', marginTop: 12 }}>
          <Space size={12}>
            <Tooltip title="上传附件">
              <Button
                type="text"
                icon={<PaperClipOutlined />}
                style={{ color: designTokens.colors.gray[500] }}
              />
            </Tooltip>
            <Tooltip title="上传图片">
              <Button
                type="text"
                icon={<PictureOutlined />}
                style={{ color: designTokens.colors.gray[500] }}
              />
            </Tooltip>
            <Tooltip title="上传视频">
              <Button
                type="text"
                icon={<VideoCameraOutlined />}
                style={{ color: designTokens.colors.gray[500] }}
              />
            </Tooltip>
          </Space>

          <Tooltip title={isGenerating ? '停止生成' : '发送'}>
            <Button
              type="primary"
              shape="circle"
              icon={isGenerating ? <PauseOutlined /> : <ArrowUpOutlined />}
              onClick={isGenerating ? onStop : handleSend}
              disabled={!message.trim() && !isGenerating}
              danger={isGenerating}
              style={{
                width: 44,
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            />
          </Tooltip>
        </Space>
      </div>

      {dropdown}
    </div>
  );
};

export default ContentInputPanel;
