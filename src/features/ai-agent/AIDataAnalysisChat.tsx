import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, Card, Avatar, Typography, Space, message, List, Popconfirm, Spin, Upload, Tooltip, Tag } from 'antd';
import { 
  SendOutlined, 
  ArrowLeftOutlined,
  PlusOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  DeleteOutlined,
  MessageOutlined,
  PaperClipOutlined,
  PictureOutlined,
  VideoCameraOutlined,
  ArrowUpOutlined,
  ArrowRightOutlined
} from '@ant-design/icons';
import useAuth from '../auth/hooks/useAuth';
import aiDataAnalysisChatService, {
  ChatMessage as ApiChatMessage,
  ChatSessionSummary as ApiChatSessionSummary,
  ChatAttachment,
  UpdateSessionPayload,
} from '../../shared/services/aiDataAnalysisChatService';
import type { UploadRequestOption as RcCustomRequestOptions } from 'rc-upload/lib/interface';
import './AIDataAnalysisChat.css';

const { TextArea } = Input;
const { Text, Title } = Typography;

const DEFAULT_CONTEXT_CONFIG = {
  max_tokens: 8000,
  compression_threshold: 200,
  retention_rules: ['summary', 'attribution', 'conclusion'],
};

const SUGGESTED_PROMPTS: string[] = [
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
  '为什么最近萌叔涨粉变慢了',
];

type AttachmentKind = 'file' | 'image' | 'video';

interface AttachmentDisplay extends ChatAttachment {
  id?: string;
  name?: string;
  size?: number;
  mimeType?: string;
}

interface PendingAttachment extends AttachmentDisplay {
  id: string;
  type: AttachmentKind;
  name: string;
}

type MessageSender = 'user' | 'ai' | 'system';

interface ChatMessage {
  id: string;
  content: string;
  sender: MessageSender;
  timestamp: string;
  metadata?: Record<string, unknown>;
  isPending?: boolean;
  attachments?: AttachmentDisplay[];
}

interface ChatSession {
  sessionId: string;
  title: string;
  status: 'active' | 'archived' | 'deleted';
  createdAt: string;
  scenario?: string;
  messageCount?: number;
}

interface LoadSessionsOptions {
  loadMessagesForSelection?: boolean;
}

const mapSender = (type: ApiChatMessage['message_type']): MessageSender => {
  if (type === 'ai_response') {
    return 'ai';
  }
  if (type === 'system') {
    return 'system';
  }
  return 'user';
};

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const mapAttachmentRecord = (record: Record<string, unknown>): AttachmentDisplay | null => {
  const url = typeof record.url === 'string' ? record.url : '';
  if (!url) {
    return null;
  }

  const type = typeof record.type === 'string' ? record.type : 'file';
  const id = typeof record.id === 'string' ? record.id : undefined;

  let name = typeof record.name === 'string' ? record.name : undefined;
  let size = typeof record.size === 'number' ? record.size : undefined;
  let mimeType = typeof record.mimeType === 'string' ? record.mimeType : undefined;
  const metadata = isPlainObject(record.metadata) ? record.metadata : undefined;

  if (!name && typeof record.filename === 'string') {
    name = record.filename;
  }

  if (!mimeType && typeof record.mime_type === 'string') {
    mimeType = record.mime_type as string;
  }

  if (metadata) {
    if (!name && typeof metadata.name === 'string') {
      name = metadata.name;
    }
    if (!size && typeof metadata.size === 'number') {
      size = metadata.size;
    }
    if (!mimeType && typeof metadata.mimeType === 'string') {
      mimeType = metadata.mimeType;
    }
    if (!mimeType && typeof metadata.mime_type === 'string') {
      mimeType = metadata.mime_type as string;
    }
  }

  return {
    id,
    type,
    url,
    metadata,
    name,
    size,
    mimeType,
  };
};

const extractAttachments = (apiMessage: ApiChatMessage): AttachmentDisplay[] => {
  const potentialSources: unknown[] = [];
  const rootLevel = (apiMessage as unknown as { attachments?: unknown }).attachments;
  if (rootLevel) {
    potentialSources.push(rootLevel);
  }

  if (isPlainObject(apiMessage.metadata)) {
    const { attachments } = apiMessage.metadata as Record<string, unknown>;
    if (attachments) {
      potentialSources.push(attachments);
    }
  }

  const mapped: AttachmentDisplay[] = [];

  potentialSources.forEach((source) => {
    if (Array.isArray(source)) {
      source.forEach((item) => {
        if (isPlainObject(item)) {
          const attachment = mapAttachmentRecord(item);
          if (attachment) {
            mapped.push(attachment);
          }
        }
      });
    } else if (isPlainObject(source)) {
      const attachment = mapAttachmentRecord(source);
      if (attachment) {
        mapped.push(attachment);
      }
    }
  });

  const deduped = new Map<string, AttachmentDisplay>();
  mapped.forEach((attachment) => {
    if (!deduped.has(attachment.url)) {
      deduped.set(attachment.url, attachment);
      return;
    }

    const existing = deduped.get(attachment.url);
    if (!existing) {
      deduped.set(attachment.url, attachment);
      return;
    }

    deduped.set(attachment.url, {
      ...existing,
      ...attachment,
      metadata: attachment.metadata ?? existing.metadata,
      name: attachment.name ?? existing.name,
      size: attachment.size ?? existing.size,
      mimeType: attachment.mimeType ?? existing.mimeType,
    });
  });

  return Array.from(deduped.values());
};

const createAttachmentId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `att-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const mapApiMessage = (apiMessage: ApiChatMessage): ChatMessage => ({
  id: apiMessage.message_id,
  content: apiMessage.content,
  sender: mapSender(apiMessage.message_type),
  timestamp: apiMessage.created_at,
  metadata: apiMessage.metadata,
  attachments: extractAttachments(apiMessage),
});

const mapApiSession = (session: ApiChatSessionSummary): ChatSession => ({
  sessionId: session.session_id,
  title: session.title,
  status: session.status,
  createdAt: session.created_at,
  scenario: session.scenario,
  messageCount: session.message_count,
});

const formatTimestamp = (timestamp: string): string => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }
  return date.toLocaleString();
};

const AIDataAnalysisChat: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSessionsLoading, setIsSessionsLoading] = useState(false);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [conversations, setConversations] = useState<ChatSession[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [contextSummary, setContextSummary] = useState<Record<string, unknown> | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [hasActiveSession, setHasActiveSession] = useState(false);
  const [isNewSessionDraft, setIsNewSessionDraft] = useState(false);

  const userRoleLabel = useMemo(() => {
    if (!user?.roles?.length) {
      return '—';
    }
    return user.roles.map((role) => role.name).join('、');
  }, [user]);

  const keyPoints = useMemo(() => {
    if (!contextSummary) {
      return [];
    }
    const summary = contextSummary as { key_points?: unknown };
    if (!Array.isArray(summary.key_points)) {
      return [];
    }
    return summary.key_points.map((point) => String(point));
  }, [contextSummary]);

  const totalTokens = useMemo(() => {
    if (!contextSummary) {
      return null;
    }
    const summary = contextSummary as { total_tokens?: unknown };
    return typeof summary.total_tokens === 'number' ? summary.total_tokens : null;
  }, [contextSummary]);

  const compressedMessages = useMemo(() => {
    if (!contextSummary) {
      return null;
    }
    const summary = contextSummary as { compressed_messages?: unknown };
    return typeof summary.compressed_messages === 'number' ? summary.compressed_messages : null;
  }, [contextSummary]);

  const loadMessages = useCallback(async (sessionId?: string | null) => {
    if (!sessionId) {
      setMessages([]);
      setContextSummary(null);
      setHasActiveSession(false);
      return;
    }
    setIsMessagesLoading(true);
    try {
      const response = await aiDataAnalysisChatService.getMessages(sessionId, {
        page: 1,
        size: 50,
        context_optimized: true,
      });

      if (response.code !== 200) {
        throw new Error(response.message ?? '加载消息失败');
      }

      const apiData = response.data ?? { messages: [] };
      const mappedMessages = (apiData.messages ?? []).map(mapApiMessage);
  setMessages(mappedMessages);
  setContextSummary(apiData.context_summary ?? null);
  setHasActiveSession(mappedMessages.length > 0);
  setIsNewSessionDraft(false);
    } catch (error) {
      // 静默处理错误
    } finally {
      setIsMessagesLoading(false);
    }
  }, []);

  const loadSessions = useCallback(
    async (preferredSessionId?: string, options: LoadSessionsOptions = {}): Promise<boolean> => {
      const { loadMessagesForSelection = true } = options;

      try {
        const response = await aiDataAnalysisChatService.listSessions({ page: 1, size: 20, status: 'active' });
        if (response.code !== 200) {
          throw new Error(response.message ?? '加载对话列表失败');
        }

        const apiSessions = response.data?.sessions ?? [];
        const mappedSessions = apiSessions.map(mapApiSession);
        setConversations(mappedSessions);

        if (mappedSessions.length === 0) {
          setChatSession(null);
          setCurrentSessionId(null);
          setMessages([]);
          setContextSummary(null);
          setPendingAttachments([]);
          setHasActiveSession(false);
          setIsNewSessionDraft(false);
          return false;
        }

        const selectedSession =
          mappedSessions.find((session) => session.sessionId === preferredSessionId) ?? mappedSessions[0];

        setChatSession(selectedSession);
        setCurrentSessionId(selectedSession.sessionId);
        setPendingAttachments([]);
        setIsNewSessionDraft(false);
        if (loadMessagesForSelection) {
          setHasActiveSession((selectedSession.messageCount ?? 0) > 0);
        }

        if (loadMessagesForSelection) {
          await loadMessages(selectedSession.sessionId);
        }

        return true;
      } catch (error) {
        // 静默处理错误
        return false;
      }
    },
    [loadMessages],
  );

  const handleCreateSession = useCallback(() => {
    if (!user) {
      message.warning('请先登录后再创建新对话');
      return;
    }

    const newSessionId = `temp-${Date.now()}`;
    const newSession: ChatSession = {
      sessionId: newSessionId,
      title: '新对话',
      status: 'active',
      scenario: 'data_analysis',
      createdAt: new Date().toISOString(),
    };
    
    setConversations(prev => [newSession, ...prev]);
    setChatSession(newSession);
    setCurrentSessionId(newSessionId);
    setMessages([]);
    setContextSummary(null);
    setPendingAttachments([]);
    setHasActiveSession(false);
    setIsNewSessionDraft(true);
  }, [user]);

  const handleSelectConversation = (sessionId: string) => {
    if (sessionId === currentSessionId) {
      return;
    }

    const selected = conversations.find((session) => session.sessionId === sessionId);
    if (selected) {
      setChatSession(selected);
      setCurrentSessionId(sessionId);
      setContextSummary(null);
      setPendingAttachments([]);
      setInputValue('');
      setIsNewSessionDraft(false);
      setHasActiveSession((selected.messageCount ?? 0) > 0);
      void loadMessages(sessionId);
    } else {
      void loadSessions(sessionId);
    }
  };

  const handleDeleteConversation = async (conversationId: string) => {
    setIsSessionsLoading(true);
    try {
      const response = await aiDataAnalysisChatService.deleteSession(conversationId);
      if (response.code !== 200) {
        throw new Error(response.message ?? '删除对话失败');
      }

      const preferred = currentSessionId === conversationId ? undefined : currentSessionId ?? undefined;
      const hasSessions = await loadSessions(preferred);
      if (!hasSessions) {
        handleCreateSession();
      }
      // 静默删除
    } catch (error) {
      // 静默处理错误
    } finally {
      setIsSessionsLoading(false);
    }
  };

  const handleAttachmentUpload = useCallback(
    async (options: RcCustomRequestOptions, kind: AttachmentKind) => {
      const { file, onError, onSuccess, onProgress } = options;

      if (!chatSession) {
        const error = new Error('会话初始化中，请稍后重试');
        message.warning(error.message);
        onError?.(error);
        return;
      }

      const actualFile = file as File;

      setIsUploadingAttachment(true);
      onProgress?.({ percent: 35 });

      try {
        const response = await aiDataAnalysisChatService.uploadAttachment(chatSession.sessionId, actualFile);
        if (response.code !== 200 || !response.data?.attachment) {
          throw new Error(response.message ?? '上传附件失败');
        }

        const { attachment } = response.data;
        const attachmentMetadata = isPlainObject(attachment.metadata) ? attachment.metadata : {};

        const resolvedTypeValue = typeof attachment.type === 'string' ? attachment.type : kind;
        const loweredType = resolvedTypeValue.toLowerCase();
        const normalizedType: AttachmentKind = loweredType.includes('image')
          ? 'image'
          : loweredType.includes('video')
            ? 'video'
            : 'file';

        const resolvedName = attachment.name
          ?? (typeof attachment.filename === 'string' ? attachment.filename
            : typeof attachmentMetadata.name === 'string'
              ? (attachmentMetadata.name as string)
              : actualFile.name);
        const resolvedSize = attachment.size
          ?? (typeof attachmentMetadata.size === 'number' ? (attachmentMetadata.size as number) : actualFile.size);
        const resolvedMimeType = attachment.mime_type
          ?? (typeof attachmentMetadata.mimeType === 'string'
            ? (attachmentMetadata.mimeType as string)
            : typeof attachmentMetadata.mime_type === 'string'
              ? (attachmentMetadata.mime_type as string)
              : actualFile.type);

        const attachmentId = typeof attachment.id === 'string'
          ? attachment.id
          : typeof attachmentMetadata.id === 'string'
            ? (attachmentMetadata.id as string)
            : createAttachmentId();

        const newAttachment: PendingAttachment = {
          id: attachmentId,
          type: normalizedType,
          url: attachment.url,
          name: resolvedName,
          size: resolvedSize,
          mimeType: resolvedMimeType,
          metadata: {
            ...attachmentMetadata,
            name: resolvedName,
            size: resolvedSize,
            mimeType: resolvedMimeType,
            originalType: resolvedTypeValue,
          },
        };

        setPendingAttachments((previous) => [...previous, newAttachment]);
        onProgress?.({ percent: 100 });
        onSuccess?.(attachment as unknown as Record<string, unknown>, actualFile);
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error('上传附件失败'));
        // 静默处理错误
      } finally {
        setIsUploadingAttachment(false);
      }
    },
    [chatSession],
  );

  const handleAttachmentRemove = useCallback((attachmentId: string) => {
    setPendingAttachments((previous) => previous.filter((attachment) => attachment.id !== attachmentId));
  }, []);

  const renderUploadButtons = (variant: 'default' | 'hero') => {
    const disabled = !chatSession || isUploadingAttachment || isSending;
    const buildTrigger = (
      kind: AttachmentKind,
      icon: React.ReactNode,
      tooltip: string,
      accept?: string,
    ) => (
      <Tooltip key={kind} title={tooltip} placement="top">
        <Upload
          accept={accept}
          multiple={false}
          showUploadList={false}
          disabled={disabled}
          customRequest={(options) => handleAttachmentUpload(options, kind)}
        >
          <span
            role="button"
            tabIndex={disabled ? -1 : 0}
            className={`toolbar-icon-button ${variant} ${disabled ? 'disabled' : ''}`}
            aria-disabled={disabled}
            aria-label={tooltip}
            onKeyDown={(event) => {
              if (disabled) {
                return;
              }
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                (event.currentTarget as HTMLElement).click();
              }
            }}
          >
            {icon}
          </span>
        </Upload>
      </Tooltip>
    );

    return (
      <div className="toolbar-icon-group">
        {buildTrigger('file', <PaperClipOutlined />, '上传附件')}
        {buildTrigger('image', <PictureOutlined />, '上传图片', 'image/*')}
        {buildTrigger('video', <VideoCameraOutlined />, '上传视频', 'video/*')}
      </div>
    );
  };

  const resolveAttachmentIcon = (type?: string) => {
    if (!type) {
      return <PaperClipOutlined />;
    }
    const lowered = type.toLowerCase();
    if (lowered.includes('image') || lowered.includes('png') || lowered.includes('jpg') || lowered === 'image') {
      return <PictureOutlined />;
    }
    if (lowered.includes('video')) {
      return <VideoCameraOutlined />;
    }
    return <PaperClipOutlined />;
  };

  const renderAttachmentPreview = (variant: 'default' | 'hero') => {
    if (pendingAttachments.length === 0 && !isUploadingAttachment) {
      return null;
    }

    return (
      <div className={`attachment-preview ${variant}`}>
        {pendingAttachments.map((attachment) => (
          <Tag
            key={attachment.id}
            className="attachment-tag"
            closable
            onClose={(event) => {
              event.preventDefault();
              handleAttachmentRemove(attachment.id);
            }}
            icon={resolveAttachmentIcon(attachment.type)}
          >
            {attachment.name}
          </Tag>
        ))}
        {isUploadingAttachment && (
          <Tag className="attachment-tag uploading">
            <Spin size="small" />
            <span>附件上传中...</span>
          </Tag>
        )}
      </div>
    );
  };

  const handleSendMessage = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      return;
    }

    if (!user) {
      message.warning('请先登录后再使用AI数据分析功能');
      return;
    }

    const now = new Date().toISOString();
    const optimisticId = `temp-${Date.now()}`;
    const optimisticMessage: ChatMessage = {
      id: optimisticId,
      content: trimmed,
      sender: 'user',
      timestamp: now,
      isPending: false,
    };

    // 添加用户消息
    setMessages((prev) => [...prev, optimisticMessage]);
    setInputValue('');
    setHasActiveSession(true);
    setIsNewSessionDraft(false);

    // 模拟AI回复
    setTimeout(() => {
      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        content: '这是一个模拟的AI回复。实际应用中这里会显示AI的分析结果。',
        sender: 'ai',
        timestamp: new Date().toISOString(),
        isPending: false,
      };
      setMessages((prev) => [...prev, aiMessage]);
    }, 1000);
  };

  useEffect(() => {
    if (!user) {
      setConversations([]);
      setMessages([]);
      setChatSession(null);
      setCurrentSessionId(null);
      setContextSummary(null);
      setPendingAttachments([]);
      setHasActiveSession(false);
      setIsNewSessionDraft(false);
      return;
    }

    let cancelled = false;

    const initialize = async () => {
      setIsSessionsLoading(true);
      const hasSessions = await loadSessions();
      if (!cancelled && !hasSessions) {
        handleCreateSession();
      }
      if (!cancelled) {
        setIsSessionsLoading(false);
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [user, loadSessions, handleCreateSession]);

  const loadConversation = (conversationId: string) => {
    handleSelectConversation(conversationId);
  };

  const deleteConversation = (conversationId: string) => {
    void handleDeleteConversation(conversationId);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const hasMessages = messages.length > 0;
  const hasDraftContent = inputValue.trim().length > 0;
  const isSendDisabled =
    !hasDraftContent ||
    isSending ||
    isUploadingAttachment ||
    (!chatSession && !isNewSessionDraft);

  // 默认状态（空状态）的输入框组件 - 完全独立
  const renderHeroInputControls = () => {
    return (
      <div className="hero-input-wrapper">
        <TextArea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="输入你想分析的达人数据"
          autoSize={{ minRows: 6, maxRows: 12 }}
          className="hero-textarea"
          disabled={isSending}
        />
        <div className="hero-toolbar">
          {renderUploadButtons('hero')}
          <Button
            type="primary"
            shape="circle"
            icon={<ArrowUpOutlined />}
            onClick={handleSendMessage}
            disabled={isSendDisabled}
            className="hero-send-button"
            loading={isSending}
          />
        </div>
        {renderAttachmentPreview('hero')}
      </div>
    );
  };

  // 聊天窗口状态的输入框组件 - 完全独立
  const renderChatInputControls = () => {
    return (
      <div className="chat-input-wrapper">
        <div className="chat-input-container">
          <Button
            type="text"
            icon={<PlusOutlined />}
            className="chat-add-button"
            onClick={() => {/* TODO: 添加附件功能 */}}
          />
          <TextArea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="发消息"
            autoSize={{ minRows: 1, maxRows: 4 }}
            className="chat-textarea"
            disabled={isSending}
          />
          <Button
            type="primary"
            shape="circle"
            icon={<SendOutlined />}
            onClick={handleSendMessage}
            disabled={isSendDisabled}
            className="chat-send-button"
            loading={isSending}
          />
        </div>
        {renderAttachmentPreview('default')}
      </div>
    );
  };

  const handleSuggestionSelect = (prompt: string) => {
    setInputValue(prompt);
  };

  if (!user) {
    return (
      <div className="ai-chat-error">
        <Card>
          <Text>请先登录后再使用AI数据分析功能</Text>
          <Button 
            type="primary" 
            onClick={() => navigate('/login')}
            style={{ marginLeft: 16 }}
          >
            去登录
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="ai-data-analysis-chat">
      {/* Sidebar */}
      <div className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          {!sidebarCollapsed && (
            <>
              <Button
                type="text"
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/data')}
                className="sidebar-back-button"
              >
                返回
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleCreateSession}
                className="new-chat-button"
              >
                新建对话
              </Button>
            </>
          )}
        </div>

        {!sidebarCollapsed && (
          <div className="conversations-list">
            <div className="conversations-section">
              <div className="conversations-section-title">历史对话</div>
              <List
                size="small"
                dataSource={conversations}
                loading={isSessionsLoading}
                renderItem={(conversation) => (
                  <List.Item
                    key={conversation.sessionId}
                    className={`conversation-item ${conversations.indexOf(conversation) === 0 ? 'active' : ''}`}
                    onClick={() => loadConversation(conversation.sessionId)}
                    actions={[
                      <Popconfirm
                        key="delete"
                        title="确定删除这个对话吗？"
                        onConfirm={() => deleteConversation(conversation.sessionId)}
                        onCancel={(e) => e?.stopPropagation()}
                      >
                        <Button
                          type="text"
                          size="small"
                          icon={<DeleteOutlined />}
                          onClick={(e) => e.stopPropagation()}
                          className="delete-button"
                        />
                      </Popconfirm>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={<Avatar icon={<MessageOutlined />} size="small" />}
                      title={
                        <Text ellipsis className="conversation-title">
                          {conversation.title}
                        </Text>
                      }
                    />
                  </List.Item>
                )}
                locale={{ emptyText: '暂无对话历史' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Chat Area */}
      <div className={`chat-main ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>

        {/* Messages Container */}
        {!hasMessages && !isSending ? (
          <div className="chat-empty-state">
            {isMessagesLoading ? (
              <Spin tip="加载消息中..." />
            ) : (
              <div className="empty-state-content">
                <Title level={3} className="prompt-title">
                  一句话做数据分析
                </Title>
                
                <Card className="prompt-card" bordered={false}>
                  {renderHeroInputControls()}
                </Card>
                <div className="suggested-prompts">
                  {SUGGESTED_PROMPTS.map((prompt, index) => (
                    <Button
                      key={`${prompt}-${index}`}
                      type="default"
                      className="suggested-prompt"
                      onClick={() => handleSuggestionSelect(prompt)}
                    >
                      {prompt}
                      <ArrowRightOutlined style={{ fontSize: '12px' }} />
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="messages-container">
              {isMessagesLoading ? (
                <div className="messages-loading">
                  <Spin tip="加载消息中..." />
                </div>
              ) : (
                messages.map((messageEntry) => {
                  const attachmentList = messageEntry.attachments ?? [];
                  return (
                    <div
                      key={messageEntry.id}
                      className={`message-wrapper ${messageEntry.sender}`}
                    >
                      <Card
                        size="small"
                        className={`message-card ${messageEntry.sender} ${messageEntry.isPending ? 'pending' : ''}`}
                      >
                        <Space direction="vertical" size={6}>
                          {!!messageEntry.content && (
                            <Text>{messageEntry.content}</Text>
                          )}
                          {attachmentList.length > 0 && (
                            <div className="message-attachments">
                              {attachmentList.map((attachment) => (
                                <a
                                  key={`${attachment.url}-${attachment.id ?? attachment.name ?? ''}`}
                                  href={attachment.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="message-attachment-link"
                                >
                                  {resolveAttachmentIcon(attachment.type)}
                                  <span>{attachment.name ?? '附件'}</span>
                                </a>
                              ))}
                            </div>
                          )}
                        </Space>
                      </Card>
                    </div>
                  );
                })
              )}

              {isSending && (
                <div className="message-wrapper ai">
                  <Card size="small" className="message-card ai loading">
                    <Text>AI正在思考中...</Text>
                  </Card>
                </div>
              )}
            </div>

            {(keyPoints.length > 0 || totalTokens !== null || compressedMessages !== null) && (
              <Card size="small" className="context-summary-card">
                <Space direction="vertical" size={4}>
                  <Text type="secondary">
                    上下文摘要
                    {totalTokens !== null ? ` · Tokens ${totalTokens}` : ''}
                    {compressedMessages !== null ? ` · 压缩消息 ${compressedMessages}` : ''}
                  </Text>
                  {keyPoints.length > 0 && (
                    <div className="context-summary-points">
                      {keyPoints.map((point) => (
                        <Text key={point} type="secondary" style={{ display: 'block' }}>
                          • {point}
                        </Text>
                      ))}
                    </div>
                  )}
                </Space>
              </Card>
            )}

            <div className="input-area">
              {renderChatInputControls()}
            </div>
          </>
        )}
      </div>

    </div>
  );
};

export default AIDataAnalysisChat;