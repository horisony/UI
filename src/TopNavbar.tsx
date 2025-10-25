import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { MenuProps } from 'antd';
import { Avatar, Button, Dropdown, Layout, Menu, Typography } from 'antd';
import {
  IdcardOutlined,
  LoginOutlined,
  LogoutOutlined,
  MessageOutlined,
  UserOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import type { AuthRole } from './features/auth/types';
import { fetchMcnOverview } from './shared/services/permissionService';

const { Header } = Layout;
const { Text, Title } = Typography;

const TAB_DEFINITIONS: Array<{ key: TopNavTabKey; label: string }> = [
  { key: 'data', label: '智慧数据管家' },
  { key: 'content', label: '内容运营' },
  { key: 'commercial', label: '商业化' },
  { key: 'ai', label: 'AI 经纪人' },
];

const TAB_MODULE_REQUIREMENTS: Record<TopNavTabKey, string[]> = {
  data: ['PLUSCO001'],
  content: ['PLUSCO002'],
  commercial: ['PLUSCO003'],
  ai: ['PLUSCO004'],
};

const MODULE_LABEL_ENTRIES: Array<[string, TopNavTabKey]> = [
  ['AI 数据管家', 'data'],
  ['智慧数据管家', 'data'],
  ['数据管家', 'data'],
  ['AI 内容厨房', 'content'],
  ['内容运营', 'content'],
  ['内容厨房', 'content'],
  ['AI 商业助理', 'commercial'],
  ['商业化', 'commercial'],
  ['商业助理', 'commercial'],
  ['AI 经纪人', 'ai'],
  ['经纪人', 'ai'],
];

const normalizeModuleToken = (value: string): string => value.replace(/\s+/g, '').toLowerCase();

const MODULE_LABEL_LOOKUP = MODULE_LABEL_ENTRIES.reduce<Record<string, TopNavTabKey>>((acc, [label, key]) => {
  acc[normalizeModuleToken(label)] = key;
  return acc;
}, {});

const resolveTabKeyFromLabel = (label: string | null | undefined): TopNavTabKey | undefined => {
  if (!label) {
    return undefined;
  }
  return MODULE_LABEL_LOOKUP[normalizeModuleToken(label)];
};

interface UserSnapshot {
  name: string;
  email?: string;
  avatar?: string | null;
  roles?: AuthRole[];
}

type TopNavTabKey = 'data' | 'content' | 'commercial' | 'ai';

interface TopNavbarProps {
  activeTab: string;
  onTabChange: (key: string) => void;
  userInfo: UserSnapshot | null;
  onLogin: () => void;
  onLogout: () => void;
  onProfile: () => void;
  onPermissionManage?: (role: AuthRole) => void;
  onLogoClick?: () => void;
  isOperationsMode?: boolean;
  operationsLabel?: string;
}

const brandButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  border: 'none',
  background: 'transparent',
  padding: 0,
  cursor: 'pointer',
  outline: 'none',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '0 24px',
  background: '#ffffff',
  borderBottom: '1px solid #f0f0f0',
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
  zIndex: 10,
};

const menuStyle: React.CSSProperties = {
  flex: 1,
  minWidth: 0,
  borderBottom: 'none',
  marginLeft: 48,
};

const operationsTitleStyle: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 16,
  fontWeight: 600,
  color: '#1f2933',
};

const actionsStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 24,
  flexShrink: 0,
};

const userInfoWrapperStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  cursor: 'pointer',
  maxWidth: 220,
};

const userInfoTextStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  lineHeight: 1.2,
  maxWidth: 160,
  overflow: 'hidden',
};

const userInfoLineStyle: React.CSSProperties = {
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  width: '100%',
};

const TopNavbar: React.FC<TopNavbarProps> = ({
  activeTab,
  onTabChange,
  userInfo,
  onLogin,
  onLogout,
  onProfile,
  onPermissionManage,
  onLogoClick,
  isOperationsMode = false,
  operationsLabel,
}) => {
  const [overviewModules, setOverviewModules] = useState<string[] | null | undefined>(undefined);
  const [overviewModuleLabels, setOverviewModuleLabels] = useState<string[]>([]);

  const operationsHeading = operationsLabel ?? '运营后台';
  const primaryRoleType = userInfo?.roles?.[0]?.roleType ?? null;

  const roleModules = useMemo(() => {
    if (!userInfo?.roles?.length) {
      return [] as string[];
    }
    const moduleSet = new Set<string>();
    userInfo.roles.forEach((role) => {
      (role.modules ?? []).forEach((moduleId) => {
        if (moduleId) {
          moduleSet.add(moduleId.toUpperCase());
        }
      });
    });
    return Array.from(moduleSet);
  }, [userInfo?.roles]);

  useEffect(() => {
    let isCancelled = false;

    if (!primaryRoleType) {
      setOverviewModules(undefined);
      setOverviewModuleLabels([]);
      return;
    }

    const loadModules = async () => {
      try {
        const response = await fetchMcnOverview({ roleType: primaryRoleType });
        if (isCancelled) {
          return;
        }
        const modulesFromOverview = [
          ...(response.permissions_summary?.map((item) => item.module_id) ?? []),
          ...(response.available_module_labels?.map((item) => item.module_id) ?? []),
          ...(response.available_modules ?? []),
        ]
          .filter((moduleId): moduleId is string => typeof moduleId === 'string' && moduleId.trim().length > 0)
          .map((moduleId) => moduleId.toUpperCase());
        setOverviewModules(Array.from(new Set(modulesFromOverview)));
        const moduleLabelsFromOverview = [
          ...(response.permissions_summary?.map((item) => item.module_label) ?? []),
          ...(response.available_module_labels?.map((item) => item.module_label) ?? []),
        ].filter((label): label is string => typeof label === 'string' && label.trim().length > 0);
        setOverviewModuleLabels(Array.from(new Set(moduleLabelsFromOverview)));
      } catch (error) {
        if (!isCancelled) {
          // eslint-disable-next-line no-console
          console.error('Failed to load module permissions:', error);
          setOverviewModules(null);
          setOverviewModuleLabels([]);
        }
      }
    };

    void loadModules();

    return () => {
      isCancelled = true;
    };
  }, [primaryRoleType]);

  const combinedModuleSet = useMemo(() => {
    const modules = new Set<string>();
    roleModules.forEach((moduleId) => modules.add(moduleId));
    if (Array.isArray(overviewModules)) {
      overviewModules.forEach((moduleId) => modules.add(moduleId));
    }
    return modules;
  }, [overviewModules, roleModules]);

  const shouldApplyTabFilter = useMemo(
    () =>
      Array.isArray(overviewModules) ||
      overviewModuleLabels.length > 0 ||
      combinedModuleSet.size > 0,
    [combinedModuleSet, overviewModuleLabels, overviewModules],
  );

  const visibleTabs = useMemo(() => {
    if (!shouldApplyTabFilter) {
      return TAB_DEFINITIONS;
    }

    const allowedByLabel = new Set<TopNavTabKey>();
    overviewModuleLabels.forEach((label) => {
      const tabKey = resolveTabKeyFromLabel(label);
      if (tabKey) {
        allowedByLabel.add(tabKey);
      }
    });

    if (combinedModuleSet.size === 0 && allowedByLabel.size === 0) {
      return [] as Array<{ key: TopNavTabKey; label: string }>;
    }

    return TAB_DEFINITIONS.filter((tab) => {
      const requiredModules = TAB_MODULE_REQUIREMENTS[tab.key] ?? [];
      const hasModuleRequirement =
        requiredModules.length === 0
          ? combinedModuleSet.size > 0
          : requiredModules.some((moduleId) => combinedModuleSet.has(moduleId.toUpperCase()));
      const allowedViaLabel = allowedByLabel.has(tab.key);
      return hasModuleRequirement || allowedViaLabel;
    });
  }, [combinedModuleSet, overviewModuleLabels, shouldApplyTabFilter]);

  const defaultTabKey = useMemo(
    () => visibleTabs[0]?.key ?? TAB_DEFINITIONS[0].key,
    [visibleTabs],
  );

  const handleLogoButtonClick = useCallback(() => {
    if (onLogoClick) {
      onLogoClick();
      return;
    }
    if (!isOperationsMode && visibleTabs.length > 0) {
      onTabChange(defaultTabKey);
    }
  }, [defaultTabKey, isOperationsMode, onLogoClick, onTabChange, visibleTabs]);

  useEffect(() => {
    if (isOperationsMode || visibleTabs.length === 0) {
      return;
    }
    const isActiveTabVisible = visibleTabs.some((tab) => tab.key === activeTab);
    if (!isActiveTabVisible && visibleTabs[0]) {
      onTabChange(visibleTabs[0].key);
    }
  }, [activeTab, isOperationsMode, onTabChange, visibleTabs]);

  const allowedRoleTokens = useMemo(() => (
    new Set([
      'plusco_role_department',
      'plusco_role_mcn_department',
      'plusco_role_mcn',
      'plusco_role_super_admin',
      'plusco_role_mcn_employee',
    ].map((token) => token.toLowerCase()))
  ), []);

  const permissionRoles = useMemo(() => {
    if (!userInfo?.roles?.length) {
      return [] as AuthRole[];
    }
    return userInfo.roles.filter((role) => {
      const candidates = [role.roleType, role.name]
        .filter(Boolean)
        .map((value) => value!.toString().toLowerCase());
      return candidates.some((candidate) => allowedRoleTokens.has(candidate));
    });
  }, [allowedRoleTokens, userInfo?.roles]);

  const menuItems = useMemo<MenuProps['items']>(() => {
    if (!userInfo) {
      return [
        {
          key: 'login',
          label: '立即登录',
          icon: <LoginOutlined />,
        },
      ];
    }

    const items: MenuProps['items'] = [
      {
        key: 'profile',
        label: '个人资料',
        icon: <IdcardOutlined />,
      },
    ];

    if (permissionRoles.length > 0) {
      items.push({
        key: 'permission-management',
        label: '权限管理',
        icon: <SafetyCertificateOutlined />,
      });
    }

    items.push({ type: 'divider' });
    items.push({
      key: 'logout',
      label: '退出登录',
      icon: <LogoutOutlined />,
    });

    return items;
  }, [permissionRoles, userInfo]);

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'profile') {
      onProfile();
      return;
    }
    if (key === 'logout') {
      onLogout();
      return;
    }
    if (key === 'login') {
      onLogin();
      return;
    }
    if (key === 'permission-management') {
      if (permissionRoles.length === 0) {
        return;
      }
      const [targetRole] = permissionRoles;
      onPermissionManage?.(targetRole);
      return;
    }
  };

  const handleTabSelect: MenuProps['onClick'] = ({ key }) => {
    onTabChange(key);
  };

  return (
    <Header style={headerStyle}>
      <button type="button" style={brandButtonStyle} onClick={handleLogoButtonClick} aria-label="返回主页">
        <img src="/brand/PLUSCO-logo.png" alt="PLUSCO" style={{ width: 40, height: 40 }} />
        <Title level={4} style={{ margin: 0 }}>
          PLUSCO
        </Title>
      </button>

      {isOperationsMode ? (
        <div style={operationsTitleStyle}>{operationsHeading}</div>
      ) : (
        <Menu
          mode="horizontal"
          selectedKeys={[activeTab]}
          items={visibleTabs}
          onClick={handleTabSelect}
          style={menuStyle}
        />
      )}

      <div style={actionsStyle}>
        <Button shape="circle" icon={<MessageOutlined />} />
        <Dropdown
          menu={{ items: menuItems, onClick: handleMenuClick }}
          trigger={['hover', 'click']}
          placement="bottomRight"
        >
          <div style={userInfoWrapperStyle}>
            {userInfo ? (
              userInfo.avatar ? (
                <Avatar src={userInfo.avatar} alt={userInfo.name} />
              ) : (
                <Avatar>{userInfo.name.charAt(0)}</Avatar>
              )
            ) : (
              <Avatar icon={<UserOutlined />} />
            )}
            <div style={userInfoTextStyle}>
              <Text strong style={userInfoLineStyle}>
                {userInfo?.name ?? '访客'}
              </Text>
              <Text type="secondary" style={{ ...userInfoLineStyle, fontSize: 12 }}>
                {userInfo?.email ?? '未登录'}
              </Text>
            </div>
          </div>
        </Dropdown>
      </div>
    </Header>
  );
};

export default TopNavbar;
