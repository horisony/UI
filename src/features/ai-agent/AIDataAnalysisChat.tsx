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
  ArrowUpOutlined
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
  '帮我分析近30天核心账号的粉丝增长趋势',
  '找出最近互动率下降的达人并给出可能原因',
  '根据上月数据推荐值得重点跟进的达人',
  '统计各平台粉丝转化率最高的内容类型',
  '请比较最近三场直播的GMV变化并分析亮点',
  '预测下周抖音主账号的粉丝增长区间',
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
      message.error(error instanceof Error ? error.message : '加载消息失败');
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
        message.error(error instanceof Error ? error.message : '加载对话列表失败');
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

    setChatSession(null);
    setCurrentSessionId(null);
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
      message.success('对话已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除对话失败');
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
        message.error(error instanceof Error ? error.message : '上传附件失败');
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

    const previousActiveState = hasActiveSession;
    const contentToSend = trimmed;
    const attachmentsPayload = pendingAttachments.map<ChatAttachment>((attachment) => ({
      type: attachment.type,
      url: attachment.url,
      metadata: {
        ...(attachment.metadata ?? {}),
        name: attachment.name,
        size: attachment.size,
        mimeType: attachment.mimeType,
      },
    }));

    const optimisticAttachments: AttachmentDisplay[] = pendingAttachments.map((attachment) => ({
      ...attachment,
      metadata: {
        ...(attachment.metadata ?? {}),
        name: attachment.name,
        size: attachment.size,
        mimeType: attachment.mimeType,
      },
    }));

    let sessionId = chatSession?.sessionId ?? null;
    let activeSession = chatSession ?? null;
    let optimisticId: string | null = null;

    const hadExistingSession = Boolean(sessionId);

    setIsSending(true);

    try {
      if (!sessionId) {
        const creationResponse = await aiDataAnalysisChatService.createSession({
          title: '新对话',
          scenario: 'data_analysis',
          context_config: DEFAULT_CONTEXT_CONFIG,
        });

        if (creationResponse.code !== 200 || !creationResponse.data) {
          throw new Error(creationResponse.message ?? '创建对话失败');
        }

        const newSession = mapApiSession(creationResponse.data);
        sessionId = newSession.sessionId;
        activeSession = newSession;
        setChatSession(newSession);
        setCurrentSessionId(sessionId);
        setIsNewSessionDraft(false);
        setConversations((prev) => {
          const filtered = prev.filter((conversation) => conversation.sessionId !== sessionId);
          return [newSession, ...filtered];
        });
      } else {
        setIsNewSessionDraft(false);
      }

      const now = new Date().toISOString();
      optimisticId = `temp-${Date.now()}`;
      const optimisticMessage: ChatMessage = {
        id: optimisticId,
        content: contentToSend,
        sender: 'user',
        timestamp: now,
        isPending: true,
        attachments: optimisticAttachments,
      };

      setMessages((prev) => [...prev, optimisticMessage]);
      setInputValue('');
      setHasActiveSession(true);

      const response = await aiDataAnalysisChatService.sendMessage(sessionId!, {
        content: contentToSend,
        message_type: 'text',
        attachments: attachmentsPayload.length > 0 ? attachmentsPayload : undefined,
        options: {
          enable_search: true,
          enable_code_generation: true,
          priority: 'normal',
        },
      });

      if (response.code !== 200 || !response.data) {
        throw new Error(response.message ?? '发送消息失败');
      }

      if (attachmentsPayload.length > 0) {
        setPendingAttachments([]);
      }

      await loadMessages(sessionId!);
      void loadSessions(sessionId!, { loadMessagesForSelection: false });

      const shouldRename = (activeSession?.title ?? '新对话') === '新对话';
      if (shouldRename) {
        const newTitle = contentToSend.length > 20 ? `${contentToSend.slice(0, 20)}...` : contentToSend;

        setChatSession((prev) => (prev ? { ...prev, title: newTitle } : prev));
        setConversations((prev) =>
          prev.map((session) => (session.sessionId === sessionId ? { ...session, title: newTitle } : session)),
        );

        const payload: UpdateSessionPayload = { title: newTitle };
        void aiDataAnalysisChatService
          .updateSession(sessionId!, payload)
          .catch((error) => {
            // eslint-disable-next-line no-console
            console.warn('更新会话标题失败:', error);
          });
      }
    } catch (error) {
      if (optimisticId) {
        setMessages((prev) => prev.filter((messageEntry) => messageEntry.id !== optimisticId));
      }
      setHasActiveSession(previousActiveState);
      if (!hadExistingSession && !sessionId) {
        setIsNewSessionDraft(true);
        setChatSession(null);
        setCurrentSessionId(null);
      }
      message.error(error instanceof Error ? error.message : '发送消息失败');
    } finally {
      setIsSending(false);
    }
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

  const renderInputControls = (variant: 'default' | 'hero' = 'default') => {
    const autoSize = variant === 'hero' ? { minRows: 6, maxRows: 12 } : { minRows: 1, maxRows: 4 };
    const sendIcon = variant === 'hero' ? <ArrowUpOutlined /> : <SendOutlined />;
    const wrapperClass = `prompt-input-wrapper ${variant}`;
    const textareaClass = `prompt-textarea ${variant}`;
    const toolbarClass = `prompt-toolbar ${variant}`;
    const sendButtonClass = `prompt-send-button ${variant}`;

    return (
      <div className={wrapperClass}>
        <TextArea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="输入你想分析的达人数据"
          autoSize={autoSize}
          className={textareaClass}
          disabled={isSending}
        />
        {renderAttachmentPreview(variant)}
        <div className={toolbarClass}>
          {renderUploadButtons(variant)}
          <Button
            type="primary"
            shape={variant === 'hero' ? 'circle' : undefined}
            icon={sendIcon}
            onClick={handleSendMessage}
            disabled={isSendDisabled}
            className={sendButtonClass}
            loading={isSending}
          >
            {variant === 'hero' ? null : '发送'}
          </Button>
        </div>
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
          <div className="sidebar-controls-left">
            <Button
              type="text"
              icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="sidebar-toggle"
            />
            {sidebarCollapsed && (
              <Button
                type="text"
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/data')}
                className="sidebar-back-button"
                title="返回数据分析"
              />
            )}
          </div>
          {!sidebarCollapsed && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleCreateSession}
              className="new-chat-button"
            >
              开启新对话
            </Button>
          )}
        </div>

        {!sidebarCollapsed && (
          <div className="conversations-list">
            <List
              size="small"
              dataSource={conversations}
              loading={isSessionsLoading}
              renderItem={(conversation) => (
                <List.Item
                  key={conversation.sessionId}
                  className={`conversation-item ${hasActiveSession && currentSessionId === conversation.sessionId ? 'active' : ''}`}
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
                    description={
                      <Space size={8} direction="horizontal">
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {formatTimestamp(conversation.createdAt)}
                        </Text>
                        {typeof conversation.messageCount === 'number' && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            消息 {conversation.messageCount}
                          </Text>
                        )}
                      </Space>
                    }
                  />
                </List.Item>
              )}
              locale={{ emptyText: '暂无对话历史' }}
            />
          </div>
        )}
      </div>

      {/* Main Chat Area */}
      <div className={`chat-main ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Header */}
        <div className="chat-header">
          <div className="header-left">
            <Button 
              type="text" 
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/data')}
              className="back-button"
            >
              返回数据分析
            </Button>
            <Title level={4} className="chat-title">
              {chatSession?.title ?? (isNewSessionDraft ? '新对话' : 'AI数据分析助手')}
            </Title>
          </div>
          <div className="user-info">
            <Text type="secondary">当前用户：{user.name}</Text>
            <Text type="secondary" style={{ marginLeft: 16 }}>
              角色：{userRoleLabel}
            </Text>
          </div>
        </div>

        {/* Messages Container */}
        {!hasMessages ? (
          <div className="chat-empty-state">
            {isMessagesLoading ? (
              <Spin tip="加载消息中..." />
            ) : (
              <div className="empty-state-content">
                <Title level={3} className="prompt-title">
                  一句话做数据分析
                </Title>
                <Text type="secondary" className="prompt-subtitle">
                  描述你的问题或想要分析的达人数据，AI 将为你生成洞察
                </Text>
                <Card className="prompt-card" bordered={false}>
                  {renderInputControls('hero')}
                </Card>
                <div className="suggested-prompts">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <Button
                      key={prompt}
                      type="default"
                      className="suggested-prompt"
                      onClick={() => handleSuggestionSelect(prompt)}
                    >
                      {prompt}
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
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {messageEntry.isPending ? '发送中…' : formatTimestamp(messageEntry.timestamp)}
                          </Text>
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
              {renderInputControls()}
            </div>
          </>
        )}
      </div>

      {/* Debug Info (for development) */}
      {process.env.NODE_ENV === 'development' && (
        <Card 
          size="small" 
          title="调试信息" 
          style={{ 
            position: 'fixed', 
            bottom: 120, 
            right: 20, 
            width: 300,
            fontSize: '12px',
            zIndex: 1000
          }}
        >
          <Text>Session ID: {chatSession?.sessionId ?? '—'}</Text><br/>
          <Text>Status: {chatSession?.status ?? '—'}</Text><br/>
          <Text>Scenario: {chatSession?.scenario ?? '—'}</Text><br/>
          <Text>Messages Loaded: {messages.length}</Text><br/>
          <Text>Context Keys: {contextSummary ? Object.keys(contextSummary).length : 0}</Text>
        </Card>
      )}
    </div>
  );
};

export default AIDataAnalysisChat;