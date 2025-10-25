import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Empty,
  Form,
  Input,
  Result,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  Modal,
  Upload,
  Popconfirm,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, ReloadOutlined, ArrowLeftOutlined, UploadOutlined } from '@ant-design/icons';
import { useLocation } from 'react-router-dom';
import type { RcFile, UploadFile } from 'antd/es/upload/interface';
import {
  fetchDepartments,
  fetchDepartmentEmployees,
  fetchDepartmentTalents,
  fetchMcnEmployees,
  fetchMcnTalents,
  fetchMcnOverview,
  type DepartmentListItem,
  type EmployeeListItem,
  type McnOverviewResponse,
  type TalentListItem,
  type UpdateDepartmentPayload,
  type UpdateMemberPayload,
  updateDepartmentInfo,
  createDepartment,
  deleteDepartment,
  updateEmployeeInfo,
  createDepartmentEmployee,
  deleteDepartmentEmployee,
  updateTalentInfo,
  createDepartmentTalent,
  deleteDepartmentTalent,
  updateMcnEmployeeInfo,
  deleteMcnEmployee,
  updateMcnTalentInfo,
  deleteMcnTalent,
  importMcnEmployeesExcel,
  importMcnTalentsExcel,
} from '../../shared/services/permissionService';
import type { DepartmentListParams, EmployeeListParams, TalentListParams } from '../../shared/services/permissionService';
import useAuth from '../auth/hooks/useAuth';
import { designTokens } from '../content-ops/constants/designTokens';
import './PermissionManagementLanding.css';

const MODULE_LABELS: Record<string, string> = {
  PLUSCO001: 'AI 数据管家',
  PLUSCO002: 'AI 内容厨房',
  PLUSCO003: 'AI 商业助理',
  PLUSCO004: 'AI 经纪人',
};

interface DepartmentRecord {
  key: string;
  departmentId: string;
  name: string;
  permissions: string[];
  moduleIds: string[];
  leaderPhone?: string;
}

interface MemberRecord {
  key: string;
  id: string;
  name: string;
  phone: string;
  modules: string[];
  moduleLabels?: string[];
  departmentId: string;
}

interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
}

const { Title } = Typography;

type SidebarKey = 'mcnDepartment' | 'mcnEmployee' | 'mcnTalent' | 'brandDepartment' | 'brandEmployee';

interface SidebarOption {
  key: SidebarKey;
  label: string;
  description: string;
}

const SIDEBAR_PRESETS: Partial<Record<SidebarKey, SidebarOption>> = {
  mcnDepartment: {
    key: 'mcnDepartment',
    label: 'MCN 部门管理',
    description: '规划 MCN 旗下部门与协作关系',
  },
  mcnEmployee: {
    key: 'mcnEmployee',
    label: 'MCN 员工管理',
    description: '配置员工权限与模块访问能力',
  },
  mcnTalent: {
    key: 'mcnTalent',
    label: 'MCN 达人管理',
    description: '维护达人资源与经纪协作信息',
  },
  brandDepartment: {
    key: 'brandDepartment',
    label: '品牌部门管理',
    description: '规划品牌侧的部门组织结构',
  },
  brandEmployee: {
    key: 'brandEmployee',
    label: '品牌员工管理',
    description: '为品牌员工分配场景权限',
  },
};

const DEFAULT_PAGE_SIZE = 10;

const PermissionManagementLanding: React.FC = () => {
  const location = useLocation();
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);

  const requestedRoleName = searchParams.get('role') ?? undefined;
  const requestedRoleType = searchParams.get('role_type') ?? undefined;
  const isMcnOnlyView = searchParams.get('mcn_only') === '1';

  const { user } = useAuth();
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [overview, setOverview] = useState<McnOverviewResponse | null>(null);
  const [activeTab, setActiveTab] = useState<SidebarKey>('mcnEmployee');
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentRecord | null>(null);
  const [departmentDetailTab, setDepartmentDetailTab] = useState<'employee' | 'talent'>('employee');
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importContext, setImportContext] = useState<'employee' | 'talent'>('employee');
  const [importFile, setImportFile] = useState<RcFile | null>(null);
  const [importFileList, setImportFileList] = useState<UploadFile<RcFile>[]>([]);
  const [importSubmitting, setImportSubmitting] = useState(false);
  const [createDepartmentModalVisible, setCreateDepartmentModalVisible] = useState(false);
  const [createDepartmentSubmitting, setCreateDepartmentSubmitting] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [createContext, setCreateContext] = useState<'employee' | 'talent'>('employee');
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createTargetDepartment, setCreateTargetDepartment] = useState<{ id: string; name: string } | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editContext, setEditContext] = useState<'department' | 'employee' | 'talent' | null>(null);
  const [editTarget, setEditTarget] = useState<DepartmentRecord | MemberRecord | null>(null);
  const [editParentKey, setEditParentKey] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deletingDepartmentId, setDeletingDepartmentId] = useState<string | null>(null);
  const [deletingMemberKey, setDeletingMemberKey] = useState<string | null>(null);
  const [createDepartmentForm] = Form.useForm();
  const [createForm] = Form.useForm();
  const [form] = Form.useForm();
  const [departmentList, setDepartmentList] = useState<DepartmentRecord[]>([]);
  const [departmentPagination, setDepartmentPagination] = useState<PaginationState>({ page: 1, pageSize: 10, total: 0 });
  const [departmentLoading, setDepartmentLoading] = useState(false);
  const [departmentError, setDepartmentError] = useState<string | null>(null);
  const [employeeList, setEmployeeList] = useState<MemberRecord[]>([]);
  const [employeePagination, setEmployeePagination] = useState<PaginationState>({ page: 1, pageSize: 10, total: 0 });
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [employeeError, setEmployeeError] = useState<string | null>(null);
  const [talentList, setTalentList] = useState<MemberRecord[]>([]);
  const [talentPagination, setTalentPagination] = useState<PaginationState>({ page: 1, pageSize: 10, total: 0 });
  const [talentLoading, setTalentLoading] = useState(false);
  const [talentError, setTalentError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    const effectiveRoleType = requestedRoleType ?? user?.roles?.[0]?.roleType;
    if (!effectiveRoleType) {
      setOverviewLoading(false);
      setOverviewError('缺少角色信息');
      setOverview(null);
      return;
    }
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const response = await fetchMcnOverview({
        roleType: effectiveRoleType,
      });
      setOverview(response);
    } catch (err) {
      const message = err instanceof Error ? err.message : '主体信息获取失败';
      setOverviewError(message);
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, [requestedRoleType, user?.roles]);

  useEffect(() => {
    if (!user) {
      return;
    }
    void loadOverview();
  }, [loadOverview, user]);

  const resolvedRoleName = useMemo(
    () =>
      overview?.user?.role_name ||
      overview?.user?.role_type ||
      requestedRoleName ||
      user?.roles?.[0]?.name ||
      user?.roles?.[0]?.roleType ||
      '未提供角色名称',
    [overview?.user?.role_name, overview?.user?.role_type, requestedRoleName, user?.roles],
  );
  const resolvedRoleType = useMemo(
    () =>
      overview?.user?.role_type ||
      overview?.user?.role_id ||
      requestedRoleType ||
      user?.roles?.[0]?.roleType ||
      '未提供角色类型',
    [overview?.user?.role_id, overview?.user?.role_type, requestedRoleType, user?.roles],
  );

  const fallbackModuleIds = useMemo(() => Object.keys(MODULE_LABELS), []);
  const availableModuleLabels = useMemo(
    () =>
      overview?.available_module_labels ??
      fallbackModuleIds.map((id) => ({ module_id: id, module_label: MODULE_LABELS[id] })),
    [overview?.available_module_labels, fallbackModuleIds],
  );

  const moduleLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    availableModuleLabels.forEach((item) => {
      const id = item.module_id;
      if (typeof id === 'string' && id.trim().length > 0) {
        map[id] = item.module_label ?? MODULE_LABELS[id] ?? id;
      }
    });
    return map;
  }, [availableModuleLabels]);

  const resolvedModuleIds = useMemo(() => {
    const idsFromLabels = availableModuleLabels
      .map((item) => item.module_id)
      .filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
    if (idsFromLabels.length > 0) {
      return idsFromLabels;
    }
    const userModules = user?.modules ?? [];
    if (userModules.length > 0) {
      return userModules;
    }
    return fallbackModuleIds;
  }, [availableModuleLabels, fallbackModuleIds, user?.modules]);

  const moduleOptions = useMemo(
    () =>
      resolvedModuleIds.map((moduleId) => ({
        value: moduleId,
        label: moduleLabelMap[moduleId] ?? MODULE_LABELS[moduleId] ?? moduleId,
      })),
    [moduleLabelMap, resolvedModuleIds],
  );

  const labelToModuleId = useMemo(() => {
    const map: Record<string, string> = {};
    moduleOptions.forEach((option) => {
      const optionLabel = typeof option.label === 'string' ? option.label : `${option.label}`;
      map[optionLabel] = option.value as string;
    });
    return map;
  }, [moduleOptions]);

  const mapModulesToLabels = useCallback(
    (modules: string[]) =>
      modules.map(
        (moduleId) => moduleOptions.find((option) => option.value === moduleId)?.label ?? moduleId,
      ),
    [moduleOptions],
  );

  const normalizePermissionsToModules = useCallback(
    (permissions: string[]) => {
      if (permissions.length === 0) {
        return [...resolvedModuleIds];
      }
      const normalized = permissions.map((permission) => labelToModuleId[permission] ?? permission);
      return normalized.length > 0 ? normalized : [...resolvedModuleIds];
    },
    [labelToModuleId, resolvedModuleIds],
  );

  const editModalTitle = useMemo(() => {
    switch (editContext) {
      case 'department':
        return '编辑部门信息';
      case 'employee':
        return '编辑员工信息';
      case 'talent':
        return '编辑达人信息';
      default:
        return '编辑信息';
    }
  }, [editContext]);

  const lowerRole = `${resolvedRoleName ?? ''}${resolvedRoleType ?? ''}`.toLowerCase();
  const isMcnRole = lowerRole.includes('mcn');
  const isDepartmentRole = lowerRole.includes('部门') || lowerRole.includes('department');
  const isBrandRole = lowerRole.includes('brand') || lowerRole.includes('品牌');
  const isPluscoDepartmentRole = (resolvedRoleType ?? '').toUpperCase() === 'PLUSCO_ROLE_DEPARTMENT';

  const resolvedMcnId = useMemo(
    () => overview?.user?.user_id ?? '',
    [overview?.user?.user_id],
  );

  const resolvedImportDepartment = useMemo(
    () => {
      if (selectedDepartment) {
        return {
          id: selectedDepartment.departmentId,
          name: selectedDepartment.name,
        };
      }
      if (isDepartmentRole) {
        const roleIdentifier = overview?.user?.role_type ?? overview?.user?.role_id ?? '';
        const displayName = overview?.user?.role_name || overview?.user?.role_type || roleIdentifier;
        return {
          id: roleIdentifier,
          name: displayName,
        };
      }
      return { id: '', name: '' };
    },
    [isDepartmentRole, overview?.user?.role_id, overview?.user?.role_name, overview?.user?.role_type, selectedDepartment],
  );

  const sidebarOptions = useMemo<SidebarOption[]>(() => {
    if (isMcnRole && isMcnOnlyView) {
      return [SIDEBAR_PRESETS.mcnDepartment!];
    }

    if (isMcnRole) {
      if (isDepartmentRole) {
        // 部门账号需要同时管理员工和达人
        return [SIDEBAR_PRESETS.mcnEmployee!, SIDEBAR_PRESETS.mcnTalent!];
      }
      // MCN 主账号也需要看到员工与达人入口
      return [SIDEBAR_PRESETS.mcnDepartment!, SIDEBAR_PRESETS.mcnEmployee!, SIDEBAR_PRESETS.mcnTalent!];
    }

    if (isPluscoDepartmentRole) {
      return [SIDEBAR_PRESETS.mcnEmployee!, SIDEBAR_PRESETS.mcnTalent!];
    }

    if (isBrandRole) {
      if (isDepartmentRole) {
        return [SIDEBAR_PRESETS.brandEmployee!];
      }
      return [SIDEBAR_PRESETS.brandDepartment!, SIDEBAR_PRESETS.brandEmployee!];
    }

    return [SIDEBAR_PRESETS.mcnEmployee!];
  }, [isBrandRole, isDepartmentRole, isMcnOnlyView, isMcnRole, isPluscoDepartmentRole]);

  useEffect(() => {
    if (!sidebarOptions.some((option) => option.key === activeTab)) {
      setActiveTab(sidebarOptions[0].key);
    }
  }, [activeTab, sidebarOptions]);

  useEffect(() => {
    if (activeTab !== 'mcnDepartment') {
      setSelectedDepartment(null);
    }
  }, [activeTab]);

  const loadDepartmentList = useCallback(
    async (
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      extraParams: Partial<DepartmentListParams> = {},
    ) => {
      setDepartmentLoading(true);
      setDepartmentError(null);
      try {
        const response = await fetchDepartments({
          page,
          pageSize,
          keyword: extraParams.keyword,
          moduleId: extraParams.moduleId,
        });
        const items = response.items ?? [];
        setDepartmentList(
          items.map((item: DepartmentListItem) => ({
            key: item.department_id,
            departmentId: item.department_id,
            name: item.department_name,
            permissions:
              item.permission_module_labels?.length
                ? item.permission_module_labels
                : item.permission_modules ?? [],
            moduleIds: item.permission_modules ?? [],
            leaderPhone: item.leader_phone ?? item.phone ?? undefined,
          })),
        );
        setDepartmentPagination({
          page: response.page ?? page,
          pageSize: response.page_size ?? pageSize,
          total: response.total ?? items.length,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '部门信息获取失败';
        setDepartmentError(errorMessage);
        setDepartmentList([]);
        setDepartmentPagination((prev) => ({ ...prev, page, pageSize, total: 0 }));
        message.error(errorMessage);
      } finally {
        setDepartmentLoading(false);
      }
    },
    [],
  );

  const loadEmployeeList = useCallback(
    async (
      departmentId: string,
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      extraParams: Partial<EmployeeListParams> = {},
    ) => {
      setEmployeeLoading(true);
      setEmployeeError(null);
      try {
        const response = await fetchDepartmentEmployees(departmentId, {
          page,
          pageSize,
          keyword: extraParams.keyword,
          ...(extraParams.moduleId ? { moduleId: extraParams.moduleId } : {}),
          status: extraParams.status,
        });
        const items = response.items ?? [];
        setEmployeeList(
          items.map((item: EmployeeListItem) => ({
            key: item.employee_id,
            id: item.employee_id,
            name: item.name,
            phone: item.phone,
            modules: item.module_ids ?? [],
            moduleLabels:
              item.module_labels && item.module_labels.length > 0
                ? item.module_labels
                : (item.module_ids ?? []).map((m) => moduleLabelMap[m] ?? m),
            departmentId,
          })),
        );
        setEmployeePagination({
          page: response.page ?? page,
          pageSize: response.page_size ?? pageSize,
          total: response.total ?? items.length,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '员工信息获取失败';
        setEmployeeError(errorMessage);
        setEmployeeList([]);
        setEmployeePagination((prev) => ({ ...prev, page, pageSize, total: 0 }));
        message.error(errorMessage);
      } finally {
        setEmployeeLoading(false);
      }
    },
    [resolvedModuleIds],
  );

  const loadTalentList = useCallback(
    async (
      departmentId: string,
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      extraParams: Partial<TalentListParams> = {},
    ) => {
      setTalentLoading(true);
      setTalentError(null);
      try {
        const response = await fetchDepartmentTalents(departmentId, {
          page,
          pageSize,
          keyword: extraParams.keyword,
          ...(extraParams.moduleId ? { moduleId: extraParams.moduleId } : {}),
          status: extraParams.status,
        });
        const items = response.items ?? [];
        setTalentList(
          items.map((item: TalentListItem, index) => {
            const resolvedId = item.talent_id ?? item.employee_id ?? `talent-${index}`;
            return {
              key: resolvedId,
              id: resolvedId,
              name: item.name,
              phone: item.phone,
              modules: item.module_ids ?? [],
              moduleLabels:
                item.module_labels && item.module_labels.length > 0
                  ? item.module_labels
                  : (item.module_ids ?? []).map((m) => moduleLabelMap[m] ?? m),
              departmentId,
            };
          }),
        );
        setTalentPagination({
          page: response.page ?? page,
          pageSize: response.page_size ?? pageSize,
          total: response.total ?? items.length,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '达人信息获取失败';
        setTalentError(errorMessage);
        setTalentList([]);
        setTalentPagination((prev) => ({ ...prev, page, pageSize, total: 0 }));
        message.error(errorMessage);
      } finally {
        setTalentLoading(false);
      }
    },
    [resolvedModuleIds],
  );

  // MCN员工管理 - 直接查询MCN员工列表（用于部门账号）
  const loadMcnEmployeeList = useCallback(
    async (
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      extraParams: Partial<EmployeeListParams> = {},
    ) => {
      setEmployeeLoading(true);
      setEmployeeError(null);
      try {
        const response = await fetchMcnEmployees({
          page,
          pageSize,
          keyword: extraParams.keyword,
          ...(extraParams.moduleId ? { moduleId: extraParams.moduleId } : {}),
          status: extraParams.status,
        });
        const items = response.items ?? [];
        setEmployeeList(
          items.map((item: EmployeeListItem) => ({
            key: item.employee_id,
            id: item.employee_id,
            name: item.name,
            phone: item.phone,
            modules: item.module_ids ?? [],
            moduleLabels:
              item.module_labels && item.module_labels.length > 0
                ? item.module_labels
                : (item.module_ids ?? []).map((m) => moduleLabelMap[m] ?? m),
            departmentId: '', // MCN员工管理不需要部门ID
          })),
        );
        setEmployeePagination({
          page: response.page ?? page,
          pageSize: response.page_size ?? pageSize,
          total: response.total ?? items.length,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'MCN员工信息获取失败';
        setEmployeeError(errorMessage);
        setEmployeeList([]);
        setEmployeePagination((prev) => ({ ...prev, page, pageSize, total: 0 }));
        message.error(errorMessage);
      } finally {
        setEmployeeLoading(false);
      }
    },
    [resolvedModuleIds],
  );

  // MCN达人管理 - 直接查询MCN达人列表（用于部门账号）
  const loadMcnTalentList = useCallback(
    async (
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      extraParams: Partial<TalentListParams> = {},
    ) => {
      setTalentLoading(true);
      setTalentError(null);
      try {
        const response = await fetchMcnTalents({
          page,
          pageSize,
          keyword: extraParams.keyword,
          ...(extraParams.moduleId ? { moduleId: extraParams.moduleId } : {}),
          status: extraParams.status,
        });
        const items = response.items ?? [];
        setTalentList(
          items.map((item: TalentListItem, index) => {
            const resolvedId = item.talent_id ?? item.employee_id ?? `mcn-talent-${index}`;
            return {
              key: resolvedId,
              id: resolvedId,
              name: item.name,
              phone: item.phone,
              modules: item.module_ids ?? [],
              moduleLabels:
                item.module_labels && item.module_labels.length > 0
                  ? item.module_labels
                  : (item.module_ids ?? []).map((m) => moduleLabelMap[m] ?? m),
              departmentId: '', // MCN达人管理不需要部门ID
            };
          }),
        );
        setTalentPagination({
          page: response.page ?? page,
          pageSize: response.page_size ?? pageSize,
          total: response.total ?? items.length,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'MCN达人信息获取失败';
        setTalentError(errorMessage);
        setTalentList([]);
        setTalentPagination((prev) => ({ ...prev, page, pageSize, total: 0 }));
        message.error(errorMessage);
      } finally {
        setTalentLoading(false);
      }
    },
    [resolvedModuleIds],
  );

  useEffect(() => {
    // 根据当前活动Tab和用户角色决定加载什么数据
    if (activeTab === 'mcnDepartment') {
      void loadDepartmentList(1, DEFAULT_PAGE_SIZE);
    } else if (activeTab === 'mcnEmployee' && isDepartmentRole) {
      // 部门账号在MCN员工管理Tab下直接加载MCN员工列表
      void loadMcnEmployeeList(1, DEFAULT_PAGE_SIZE);
    } else if (activeTab === 'mcnTalent' && isDepartmentRole) {
      // 部门账号在MCN达人管理Tab下直接加载MCN达人列表
      void loadMcnTalentList(1, DEFAULT_PAGE_SIZE);
    }
  }, [activeTab, isDepartmentRole, loadDepartmentList, loadMcnEmployeeList, loadMcnTalentList]);

  const handleViewDetail = useCallback(
    (record: DepartmentRecord) => {
      if (activeTab !== 'mcnDepartment') {
        return;
      }
      setSelectedDepartment(record);
      setDepartmentDetailTab('employee');
      setEmployeePagination((prev) => ({ ...prev, page: 1 }));
      setTalentPagination((prev) => ({ ...prev, page: 1 }));
      setEmployeeError(null);
      setTalentError(null);
    },
    [activeTab],
  );

  const selectedDepartmentId = selectedDepartment?.departmentId;

  useEffect(() => {
    if (!selectedDepartmentId) {
      setEmployeeList([]);
      setEmployeePagination({ page: 1, pageSize: DEFAULT_PAGE_SIZE, total: 0 });
      setEmployeeError(null);
      setEmployeeLoading(false);
      setTalentList([]);
      setTalentPagination({ page: 1, pageSize: DEFAULT_PAGE_SIZE, total: 0 });
      setTalentError(null);
      setTalentLoading(false);
      return;
    }

    if (departmentDetailTab === 'talent') {
      void loadTalentList(selectedDepartmentId, 1, DEFAULT_PAGE_SIZE);
    } else {
      void loadEmployeeList(selectedDepartmentId, 1, DEFAULT_PAGE_SIZE);
    }
  }, [departmentDetailTab, loadEmployeeList, loadTalentList, selectedDepartmentId]);

  const handleDepartmentPageChange = useCallback(
    (page: number, pageSize?: number) => {
      const nextPageSize = pageSize ?? departmentPagination.pageSize;
      setDepartmentPagination((prev) => ({ ...prev, page, pageSize: nextPageSize }));
      void loadDepartmentList(page, nextPageSize);
    },
    [departmentPagination.pageSize, loadDepartmentList],
  );

  const handleEmployeePageChange = useCallback(
    (page: number, pageSize?: number) => {
      const nextPageSize = pageSize ?? employeePagination.pageSize;
      setEmployeePagination((prev) => ({ ...prev, page, pageSize: nextPageSize }));
      
      // 根据Tab类型和用户角色决定使用哪个加载函数
      if (activeTab === 'mcnEmployee' && isDepartmentRole) {
        // 部门账号在MCN员工管理Tab下使用MCN员工列表接口
        void loadMcnEmployeeList(page, nextPageSize);
      } else if (selectedDepartmentId) {
        // 其他情况使用部门员工接口
        void loadEmployeeList(selectedDepartmentId, page, nextPageSize);
      }
    },
    [activeTab, isDepartmentRole, employeePagination.pageSize, loadEmployeeList, loadMcnEmployeeList, selectedDepartmentId],
  );

  const handleTalentPageChange = useCallback(
    (page: number, pageSize?: number) => {
      const nextPageSize = pageSize ?? talentPagination.pageSize;
      setTalentPagination((prev) => ({ ...prev, page, pageSize: nextPageSize }));
      
      // 根据Tab类型和用户角色决定使用哪个加载函数
      if (activeTab === 'mcnTalent' && isDepartmentRole) {
        // 部门账号在MCN达人管理Tab下使用MCN达人列表接口
        void loadMcnTalentList(page, nextPageSize);
      } else if (selectedDepartmentId) {
        // 其他情况使用部门达人接口
        void loadTalentList(selectedDepartmentId, page, nextPageSize);
      }
    },
    [activeTab, isDepartmentRole, loadTalentList, loadMcnTalentList, selectedDepartmentId, talentPagination.pageSize],
  );

  const handleEditDepartment = useCallback(
    (record: DepartmentRecord) => {
      form.resetFields();
      setEditContext('department');
      setEditTarget(record);
      setEditParentKey(record.departmentId);
      const moduleSelection = record.moduleIds.length > 0
        ? record.moduleIds
        : normalizePermissionsToModules(record.permissions);
      form.setFieldsValue({
        name: record.name,
        phone: record.leaderPhone ?? undefined,
        modules: [...moduleSelection],
      });
      setEditModalVisible(true);
    },
    [form, normalizePermissionsToModules],
  );

  const handleEditMember = useCallback(
    (context: 'employee' | 'talent', record: MemberRecord, parentKey?: string) => {
      form.resetFields();
      setEditContext(context);
      setEditTarget(record);
      setEditParentKey(parentKey || ''); // 对于MCN员工/达人管理，parentKey可能为空
      const modulesSelection = record.modules.length > 0 ? record.modules : resolvedModuleIds;
      form.setFieldsValue({
        name: record.name,
        phone: record.phone,
        modules: [...modulesSelection],
      });
      setEditModalVisible(true);
    },
    [form, resolvedModuleIds],
  );

  const handleDeleteDepartment = useCallback(
    async (departmentId: string) => {
      const operatorId = user?.id ?? overview?.user?.user_id ?? '';
      if (!operatorId) {
        message.error('缺少操作者信息');
        return;
      }

      setDeletingDepartmentId(departmentId);
      try {
        await deleteDepartment(departmentId, {
          operator_id: operatorId,
          tenant_id: resolvedMcnId || undefined,
        });
        message.success('删除部门成功');
        if (selectedDepartment?.departmentId === departmentId) {
          setSelectedDepartment(null);
        }
        await loadDepartmentList(departmentPagination.page, departmentPagination.pageSize);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '删除部门失败，请稍后重试';
        message.error(errorMessage);
      } finally {
        setDeletingDepartmentId(null);
      }
    },
    [
      departmentPagination.page,
      departmentPagination.pageSize,
      loadDepartmentList,
      message,
      overview?.user?.user_id,
      resolvedMcnId,
      selectedDepartment?.departmentId,
      setSelectedDepartment,
      user?.id,
    ],
  );

  const handleDeleteMember = useCallback(
    async (context: 'employee' | 'talent', record: MemberRecord, parentKey?: string) => {
      const operatorId = user?.id ?? overview?.user?.user_id ?? '';
      if (!operatorId) {
        message.error('缺少操作者信息');
        return;
      }

      const payload = {
        operator_id: operatorId,
        tenant_id: resolvedMcnId || undefined,
      } as const;
      const targetDepartmentId = parentKey || record.departmentId;

      setDeletingMemberKey(record.key);
      try {
        if (context === 'employee') {
          if (activeTab === 'mcnEmployee' && isDepartmentRole && !targetDepartmentId) {
            await deleteMcnEmployee(record.id, payload);
            await loadMcnEmployeeList(employeePagination.page, employeePagination.pageSize);
          } else if (targetDepartmentId) {
            await deleteDepartmentEmployee(targetDepartmentId, record.id, payload);
            await loadEmployeeList(targetDepartmentId, employeePagination.page, employeePagination.pageSize);
          } else {
            message.error('缺少部门信息');
            setDeletingMemberKey(null);
            return;
          }
          message.success('删除员工成功');
        } else {
          if (activeTab === 'mcnTalent' && isDepartmentRole && !targetDepartmentId) {
            await deleteMcnTalent(record.id, payload);
            await loadMcnTalentList(talentPagination.page, talentPagination.pageSize);
          } else if (targetDepartmentId) {
            await deleteDepartmentTalent(targetDepartmentId, record.id, payload);
            await loadTalentList(targetDepartmentId, talentPagination.page, talentPagination.pageSize);
          } else {
            message.error('缺少部门信息');
            setDeletingMemberKey(null);
            return;
          }
          message.success('删除达人成功');
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '删除失败，请稍后重试';
        message.error(errorMessage);
      } finally {
        setDeletingMemberKey(null);
      }
    },
    [
      activeTab,
      deleteDepartmentEmployee,
      deleteDepartmentTalent,
      deleteMcnEmployee,
      deleteMcnTalent,
      employeePagination.page,
      employeePagination.pageSize,
      isDepartmentRole,
      loadEmployeeList,
      loadMcnEmployeeList,
      loadMcnTalentList,
      loadTalentList,
      message,
      overview?.user?.user_id,
      resolvedMcnId,
      talentPagination.page,
      talentPagination.pageSize,
      user?.id,
    ],
  );

  const handleCloseEditModal = useCallback(() => {
    setEditModalVisible(false);
    setEditContext(null);
    setEditTarget(null);
    setEditParentKey(null);
    form.resetFields();
  }, [form]);

  const handleSubmitEdit = useCallback(async () => {
    try {
      const values = await form.validateFields();
      const operatorId = user?.id ?? overview?.user?.user_id ?? '';
      if (!operatorId) {
        message.error('缺少操作者信息');
        return;
      }
      setEditSubmitting(true);
      if (!editTarget || !editContext) {
        message.error('未找到需要更新的记录');
        return;
      }

      const modules = (values.modules as string[]) ?? [];
      const newName = values.name as string;
      const newPhone = values.phone as string | undefined;

      if (editContext === 'department') {
        const department = editTarget as DepartmentRecord;
        await updateDepartmentInfo(department.departmentId, {
          operator_id: operatorId,
          department_name: newName,
          permission_modules: modules,
          phone: newPhone ?? undefined,
        });
        await loadDepartmentList(departmentPagination.page, departmentPagination.pageSize);
        setSelectedDepartment((prev) =>
          prev && prev.departmentId === department.departmentId
            ? {
                ...prev,
                name: newName,
                permissions: mapModulesToLabels(modules),
                moduleIds: modules,
              }
            : prev,
        );
        message.success('部门信息更新成功');
      } else if (editContext === 'employee') {
        if (!newPhone) {
          message.error('请输入手机号');
          return;
        }
        const member = editTarget as MemberRecord;
        
        if (activeTab === 'mcnEmployee' && isDepartmentRole) {
          // 部门账号在MCN员工管理Tab下使用MCN员工更新接口
          await updateMcnEmployeeInfo(member.id, {
            operator_id: operatorId,
            name: newName,
            phone: newPhone,
            module_ids: modules,
          } satisfies UpdateMemberPayload);
          await loadMcnEmployeeList(employeePagination.page, employeePagination.pageSize);
        } else if (editParentKey) {
          // 其他情况使用部门员工更新接口
          await updateEmployeeInfo(editParentKey, member.id, {
            operator_id: operatorId,
            name: newName,
            phone: newPhone,
            module_ids: modules,
          } satisfies UpdateMemberPayload);
          await loadEmployeeList(editParentKey, employeePagination.page, employeePagination.pageSize);
        }
        message.success('员工信息更新成功');
      } else if (editContext === 'talent') {
        if (!newPhone) {
          message.error('请输入手机号');
          return;
        }
        const member = editTarget as MemberRecord;
        
        if (activeTab === 'mcnTalent' && isDepartmentRole) {
          // 部门账号在MCN达人管理Tab下使用MCN达人更新接口
          await updateMcnTalentInfo(member.id, {
            operator_id: operatorId,
            name: newName,
            phone: newPhone,
            module_ids: modules,
          } satisfies UpdateMemberPayload);
          await loadMcnTalentList(talentPagination.page, talentPagination.pageSize);
        } else if (editParentKey) {
          // 其他情况使用部门达人更新接口
          await updateTalentInfo(editParentKey, member.id, {
            operator_id: operatorId,
            name: newName,
            phone: newPhone,
            module_ids: modules,
          } satisfies UpdateMemberPayload);
          await loadTalentList(editParentKey, talentPagination.page, talentPagination.pageSize);
        }
        message.success('达人信息更新成功');
      } else {
        message.error('未识别的编辑类型');
        return;
      }

      handleCloseEditModal();
    } catch (err: any) {
      if (err?.errorFields) {
        return;
      }
      const messageText = err instanceof Error ? err.message : '更新失败，请稍后重试';
      message.error(messageText);
    } finally {
      setEditSubmitting(false);
    }
  }, [
    activeTab,
    departmentPagination.page,
    departmentPagination.pageSize,
    editContext,
    editParentKey,
    editTarget,
    employeePagination.page,
    employeePagination.pageSize,
    form,
    handleCloseEditModal,
    isDepartmentRole,
    loadDepartmentList,
    loadEmployeeList,
    loadMcnEmployeeList,
    loadMcnTalentList,
    loadTalentList,
    mapModulesToLabels,
    overview?.user?.user_id,
    talentPagination.page,
    talentPagination.pageSize,
    user?.id,
  ]);

  const detailButtonLabel = useMemo(() => {
    if (activeTab === 'mcnDepartment') {
      return '部门详情';
    }
    if (activeTab === 'brandDepartment') {
      return '部门详情';
    }
    return '人员详情';
  }, [activeTab]);

  const columns = useMemo<ColumnsType<DepartmentRecord>>(
    () => [
      {
        title: '部门名称',
        dataIndex: 'name',
        key: 'name',
        width: 240,
      },
      {
        title: '模块权限',
        dataIndex: 'permissions',
        key: 'permissions',
        render: (permissionList: string[]) => (
          <Space size={[8, 8]} wrap>
            {permissionList.map((permission) => (
              <Tag key={permission} color="blue">
                {permission}
              </Tag>
            ))}
          </Space>
        ),
      },
      {
        title: '负责人电话',
        dataIndex: 'leaderPhone',
        key: 'leaderPhone',
        width: 160,
        render: (value?: string) => value ?? '—',
      },
      {
        title: '操作',
        key: 'actions',
        width: 260,
        render: (_, record) => {
          const disableDepartmentActions = activeTab !== 'mcnDepartment';
          const deleting = deletingDepartmentId === record.departmentId;

          return (
            <Space>
              <Button type="link" onClick={() => handleEditDepartment(record)}>
                编辑信息
              </Button>
              <Button
                type="link"
                disabled={disableDepartmentActions}
                onClick={() => handleViewDetail(record)}
              >
                {detailButtonLabel}
              </Button>
              <Popconfirm
                title="确认删除该部门？"
                okText="确认"
                cancelText="取消"
                placement="left"
                onConfirm={() => handleDeleteDepartment(record.departmentId)}
                okButtonProps={{ loading: deleting }}
                disabled={disableDepartmentActions}
              >
                <Button
                  type="link"
                  danger
                  disabled={disableDepartmentActions}
                  loading={deleting}
                >
                  删除
                </Button>
              </Popconfirm>
            </Space>
          );
        },
      },
    ],
    [activeTab, deletingDepartmentId, detailButtonLabel, handleDeleteDepartment, handleEditDepartment, handleViewDetail],
  );

  const employeeColumns = useMemo<ColumnsType<MemberRecord>>(
    () => [
      {
        title: 'ID',
        dataIndex: 'id',
        key: 'id',
        width: 120,
      },
      {
        title: '员工姓名',
        dataIndex: 'name',
        key: 'name',
      },
      {
        title: '手机号',
        dataIndex: 'phone',
        key: 'phone',
      },
      {
        title: '模块权限',
        dataIndex: 'moduleLabels',
        key: 'moduleLabels',
        render: (labels: string[]) => (
          <Space size={[8, 8]} wrap>
            {(labels ?? []).map((lbl) => (
              <Tag key={lbl} color="blue">
                {lbl}
              </Tag>
            ))}
          </Space>
        ),
      },
      {
        title: '操作',
        key: 'actions',
        width: 160,
        render: (_, record) => {
          const parentKey = selectedDepartment?.departmentId;
          // 对于MCN员工管理Tab下的部门账号，不需要parentKey
          const canManage = (activeTab === 'mcnEmployee' && isDepartmentRole) || Boolean(parentKey);
          const deleting = deletingMemberKey === record.key;
          
          return (
            <Space>
              <Button
                type="link"
                disabled={!canManage}
                onClick={() => handleEditMember('employee', record, parentKey)}
              >
                编辑信息
              </Button>
              <Popconfirm
                title="确认删除该员工？"
                okText="确认"
                cancelText="取消"
                placement="left"
                onConfirm={() => handleDeleteMember('employee', record, parentKey)}
                okButtonProps={{ loading: deleting }}
                disabled={!canManage}
              >
                <Button
                  type="link"
                  danger
                  disabled={!canManage}
                  loading={deleting}
                >
                  删除
                </Button>
              </Popconfirm>
            </Space>
          );
        },
      },
    ],
    [activeTab, deletingMemberKey, handleDeleteMember, handleEditMember, isDepartmentRole, selectedDepartment?.departmentId],
  );

  const talentColumns = useMemo<ColumnsType<MemberRecord>>(
    () => [
      {
        title: 'ID',
        dataIndex: 'id',
        key: 'id',
        width: 120,
      },
      {
        title: 'MCN 达人姓名',
        dataIndex: 'name',
        key: 'name',
      },
      {
        title: '手机号',
        dataIndex: 'phone',
        key: 'phone',
      },
      {
        title: '模块权限',
        dataIndex: 'moduleLabels',
        key: 'moduleLabels',
        render: (labels: string[]) => (
          <Space size={[8, 8]} wrap>
            {(labels ?? []).map((lbl) => (
              <Tag key={lbl} color="blue">
                {lbl}
              </Tag>
            ))}
          </Space>
        ),
      },
      {
        title: '操作',
        key: 'actions',
        width: 160,
        render: (_, record) => {
          const parentKey = selectedDepartment?.departmentId;
          // 对于MCN达人管理Tab下的部门账号，不需要parentKey
          const canManage = (activeTab === 'mcnTalent' && isDepartmentRole) || Boolean(parentKey);
          const deleting = deletingMemberKey === record.key;
          
          return (
            <Space>
              <Button
                type="link"
                disabled={!canManage}
                onClick={() => handleEditMember('talent', record, parentKey)}
              >
                编辑信息
              </Button>
              <Popconfirm
                title="确认删除该达人？"
                okText="确认"
                cancelText="取消"
                placement="left"
                onConfirm={() => handleDeleteMember('talent', record, parentKey)}
                okButtonProps={{ loading: deleting }}
                disabled={!canManage}
              >
                <Button
                  type="link"
                  danger
                  disabled={!canManage}
                  loading={deleting}
                >
                  删除
                </Button>
              </Popconfirm>
            </Space>
          );
        },
      },
    ],
    [activeTab, deletingMemberKey, handleDeleteMember, handleEditMember, isDepartmentRole, selectedDepartment?.departmentId],
  );

  const handleOpenImport = useCallback((context: 'employee' | 'talent') => {
    setImportContext(context);
    setImportFile(null);
    setImportFileList([]);
    setImportSubmitting(false);
    setImportModalVisible(true);
  }, []);

  const handleCloseImport = useCallback(() => {
    setImportModalVisible(false);
    setImportFile(null);
    setImportFileList([]);
    setImportSubmitting(false);
  }, []);

  const handleImportBeforeUpload = useCallback((file: RcFile) => {
    setImportFile(file);
    setImportFileList([
      {
        uid: file.uid,
        name: file.name,
        status: 'done',
        size: file.size,
        originFileObj: file,
      },
    ]);
    return false;
  }, []);

  const handleRemoveImportFile = useCallback(() => {
    setImportFile(null);
    setImportFileList([]);
  }, []);

  const handleOpenCreateDepartment = useCallback(() => {
    setCreateDepartmentModalVisible(true);
    setCreateDepartmentSubmitting(false);
    createDepartmentForm.resetFields();
    createDepartmentForm.setFieldsValue({
      modules: [...resolvedModuleIds],
    });
  }, [createDepartmentForm, resolvedModuleIds]);

  const handleCloseCreateDepartment = useCallback(() => {
    setCreateDepartmentModalVisible(false);
    setCreateDepartmentSubmitting(false);
    createDepartmentForm.resetFields();
  }, [createDepartmentForm]);

  const handleSubmitCreateDepartment = useCallback(async () => {
    try {
      const values = await createDepartmentForm.validateFields();
      const operatorId = user?.id ?? overview?.user?.user_id ?? '';
      if (!operatorId) {
        message.error('缺少操作者信息');
        return;
      }

      setCreateDepartmentSubmitting(true);
      const payload = {
        operator_id: operatorId,
        department_name: values.name as string,
        permission_modules: ((values.modules as string[]) ?? []).filter(Boolean),
        phone: (values.phone as string | undefined) || undefined,
      } satisfies UpdateDepartmentPayload;

      await createDepartment(payload);
      await loadDepartmentList(departmentPagination.page, departmentPagination.pageSize);
      message.success('新增部门成功');
      handleCloseCreateDepartment();
    } catch (err: any) {
      if (err?.errorFields) {
        return;
      }
      const errorMessage = err instanceof Error ? err.message : '新增部门失败，请稍后重试';
      message.error(errorMessage);
    } finally {
      setCreateDepartmentSubmitting(false);
    }
  }, [
    createDepartmentForm,
    createDepartment,
    departmentPagination.page,
    departmentPagination.pageSize,
    handleCloseCreateDepartment,
    loadDepartmentList,
    message,
    overview?.user?.user_id,
    user?.id,
  ]);

  const handleOpenCreateMember = useCallback(
    (context: 'employee' | 'talent', department?: { id: string; name: string }) => {
      const targetDepartment = department ?? null;
      if (!targetDepartment?.id) {
        message.error('请先选择部门或确认当前账号所属部门');
        return;
      }

      setCreateContext(context);
      setCreateTargetDepartment(targetDepartment);
      setCreateModalVisible(true);
      setCreateSubmitting(false);
      createForm.resetFields();
    },
    [createForm],
  );

  const handleCloseCreateMember = useCallback(() => {
    setCreateModalVisible(false);
    setCreateSubmitting(false);
    setCreateTargetDepartment(null);
    createForm.resetFields();
  }, [createForm]);

  const handleSubmitCreateMember = useCallback(async () => {
    try {
      const values = await createForm.validateFields();
      const operatorId = user?.id ?? overview?.user?.user_id ?? '';
      if (!operatorId) {
        message.error('缺少操作者信息');
        return;
      }
      if (!createTargetDepartment?.id) {
        message.error('缺少部门信息');
        return;
      }

      const payload = {
        operator_id: operatorId,
        name: values.name as string,
        phone: values.phone as string,
        module_ids: (values.modules as string[]) ?? [],
        department_id: createTargetDepartment.id,
      } satisfies UpdateMemberPayload;

      setCreateSubmitting(true);
      if (createContext === 'employee') {
        await createDepartmentEmployee(createTargetDepartment.id, payload);
        if (activeTab === 'mcnEmployee' && isDepartmentRole) {
          await loadMcnEmployeeList(employeePagination.page, employeePagination.pageSize);
        } else {
          await loadEmployeeList(createTargetDepartment.id, employeePagination.page, employeePagination.pageSize);
        }
        message.success('新增员工成功');
      } else {
        await createDepartmentTalent(createTargetDepartment.id, payload);
        if (activeTab === 'mcnTalent' && isDepartmentRole) {
          await loadMcnTalentList(talentPagination.page, talentPagination.pageSize);
        } else {
          await loadTalentList(createTargetDepartment.id, talentPagination.page, talentPagination.pageSize);
        }
        message.success('新增达人成功');
      }

      handleCloseCreateMember();
    } catch (err: any) {
      if (err?.errorFields) {
        return;
      }
      const messageText = err instanceof Error ? err.message : '新增失败，请稍后重试';
      message.error(messageText);
    } finally {
      setCreateSubmitting(false);
    }
  }, [
    activeTab,
    createContext,
    createForm,
    createTargetDepartment,
    employeePagination.page,
    employeePagination.pageSize,
    handleCloseCreateMember,
    isDepartmentRole,
    loadEmployeeList,
    loadMcnEmployeeList,
    loadMcnTalentList,
    loadTalentList,
    overview?.user?.user_id,
    talentPagination.page,
    talentPagination.pageSize,
    user?.id,
    createDepartmentEmployee,
    createDepartmentTalent,
  ]);

  const handleConfirmImport = useCallback(async () => {
    if (!importFile) {
      message.error('请选择要上传的 Excel 文件');
      return;
    }

    if (!resolvedMcnId) {
      message.error('缺少 MCN 主体信息，请刷新后重试');
      return;
    }

    if (!resolvedImportDepartment.id) {
      message.error('请先选择部门或确认当前账号所属部门');
      return;
    }

    const formData = new FormData();
    formData.append('mcn_id', resolvedMcnId);
    formData.append('department_id', resolvedImportDepartment.id);
    formData.append('excel', importFile);

    setImportSubmitting(true);
    try {
      if (importContext === 'employee') {
        await importMcnEmployeesExcel(formData);
        if (activeTab === 'mcnEmployee' && isDepartmentRole) {
          await loadMcnEmployeeList(employeePagination.page, employeePagination.pageSize);
        } else if (resolvedImportDepartment.id) {
          await loadEmployeeList(resolvedImportDepartment.id, employeePagination.page, employeePagination.pageSize);
        }
        message.success('批量新增员工成功');
      } else {
        await importMcnTalentsExcel(formData);
        if (activeTab === 'mcnTalent' && isDepartmentRole) {
          await loadMcnTalentList(talentPagination.page, talentPagination.pageSize);
        } else if (resolvedImportDepartment.id) {
          await loadTalentList(resolvedImportDepartment.id, talentPagination.page, talentPagination.pageSize);
        }
        message.success('批量新增达人成功');
      }
      handleCloseImport();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '导入失败，请稍后重试';
      message.error(errorMessage);
    } finally {
      setImportSubmitting(false);
    }
  }, [
    activeTab,
    employeePagination.page,
    employeePagination.pageSize,
    handleCloseImport,
    importMcnEmployeesExcel,
    importMcnTalentsExcel,
    importContext,
    importFile,
    isDepartmentRole,
    loadEmployeeList,
    loadMcnEmployeeList,
    loadMcnTalentList,
    loadTalentList,
    message,
    resolvedImportDepartment.id,
    resolvedMcnId,
    talentPagination.page,
    talentPagination.pageSize,
  ]);

  const renderDepartmentTable = () => (
    <>
      {departmentError && (
        <Alert
          type="error"
          showIcon
          message="部门信息加载失败"
          description={departmentError}
          action={(
            <Button
              size="small"
              type="link"
              onClick={() => handleDepartmentPageChange(departmentPagination.page, departmentPagination.pageSize)}
            >
              重新加载
            </Button>
          )}
          style={{ marginBottom: 16 }}
        />
      )}
      <Table
        className="permission-table"
        columns={columns}
        dataSource={departmentList}
        rowKey="key"
        loading={departmentLoading}
        pagination={{
          current: departmentPagination.page,
          pageSize: departmentPagination.pageSize,
          total: departmentPagination.total,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
          onChange: handleDepartmentPageChange,
          onShowSizeChange: handleDepartmentPageChange,
        }}
        locale={{
          emptyText: departmentError ? '暂时无法加载部门数据' : '暂无部门数据，请先添加部门',
        }}
      />
    </>
  );

  const renderMemberTable = (context: 'employee' | 'talent') => {
    const isEmployee = context === 'employee';
    const loadingState = isEmployee ? employeeLoading : talentLoading;
    const errorState = isEmployee ? employeeError : talentError;
    const dataSource = isEmployee ? employeeList : talentList;
    const paginationState = isEmployee ? employeePagination : talentPagination;
    const columnsDef = isEmployee ? employeeColumns : talentColumns;
    const handlePageChange = isEmployee ? handleEmployeePageChange : handleTalentPageChange;
    const emptyDescription = isEmployee ? '暂无员工数据' : '暂无达人数据';

    // 对于MCN员工管理和MCN达人管理Tab下的部门账号，不需要选择部门
    const needDepartmentSelection = !((activeTab === 'mcnEmployee' || activeTab === 'mcnTalent') && isDepartmentRole);
    
    if (needDepartmentSelection && !selectedDepartmentId) {
      return <Empty description="请先选择一个部门" />;
    }

    const handleRetry = () => {
      if (isEmployee) {
        if (activeTab === 'mcnEmployee' && isDepartmentRole) {
          void loadMcnEmployeeList(paginationState.page, paginationState.pageSize);
        } else if (selectedDepartmentId) {
          void loadEmployeeList(selectedDepartmentId, paginationState.page, paginationState.pageSize);
        }
      } else {
        if (activeTab === 'mcnTalent' && isDepartmentRole) {
          void loadMcnTalentList(paginationState.page, paginationState.pageSize);
        } else if (selectedDepartmentId) {
          void loadTalentList(selectedDepartmentId, paginationState.page, paginationState.pageSize);
        }
      }
    };

    return (
      <>
        {errorState && (
          <Alert
            type="error"
            showIcon
            message={isEmployee ? '员工信息加载失败' : '达人信息加载失败'}
            description={errorState}
            action={(
              <Button size="small" type="link" onClick={handleRetry}>
                重新加载
              </Button>
            )}
            style={{ marginBottom: 16 }}
          />
        )}
        <Table
          className="permission-table"
          columns={columnsDef}
          dataSource={dataSource}
          rowKey="key"
          loading={loadingState}
          pagination={{
            current: paginationState.page,
            pageSize: paginationState.pageSize,
            total: paginationState.total,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: handlePageChange,
            onShowSizeChange: handlePageChange,
          }}
          locale={{
            emptyText: emptyDescription,
          }}
        />
      </>
    );
  };

  const tableTitle = useMemo(() => {
    switch (activeTab) {
      case 'mcnTalent':
        return '达人团队列表';
      case 'mcnDepartment':
        return 'MCN 部门列表';
      case 'brandDepartment':
        return '品牌部门列表';
      case 'brandEmployee':
        return '品牌员工权限列表';
      case 'mcnEmployee':
      default:
        return '部门权限列表';
    }
  }, [activeTab]);

  return (
    <div
      className={`permission-layout${sidebarOptions.length > 0 ? ' permission-layout--with-sidebar' : ''}`}
      style={{ backgroundColor: designTokens.colors.background }}
    >
      {sidebarOptions.length > 0 && (
        <aside className="permission-tab-sidebar">
          <div className="permission-tab-list">
            {sidebarOptions.map((option) => {
              const active = activeTab === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  className={`permission-tab-item${active ? ' permission-tab-item--active' : ''}`}
                  onClick={() => setActiveTab(option.key)}
                >
                  <span className="permission-tab-label">{option.label}</span>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      <main className="permission-main">
        <Card
          className="permission-main-card"
          bordered={false}
          style={{ boxShadow: designTokens.shadows.lg }}
          bodyStyle={{ display: 'flex', flexDirection: 'column', gap: 24 }}
        >
          {overviewLoading ? (
            <div className="permission-loading">
              <Spin size="large" tip="正在加载主体信息" />
            </div>
          ) : overviewError ? (
            <Result
              status="error"
              title="主体信息加载失败"
              subTitle={overviewError}
              extra={(
                <Button type="primary" icon={<ReloadOutlined />} onClick={() => void loadOverview()}>
                  重试
                </Button>
              )}
            />
          ) : overview ? (
            <>
              <Descriptions column={3} bordered size="small">
                <Descriptions.Item label="角色名称">{resolvedRoleName}</Descriptions.Item>
                <Descriptions.Item label="角色类型">{resolvedRoleType}</Descriptions.Item>
                <Descriptions.Item label="联系电话">
                  {overview?.user?.user_phone ?? overview?.contact_phone ?? user?.phone ?? '未提供手机号'}
                </Descriptions.Item>
                <Descriptions.Item label="可用模块" span={3}>
                  {moduleOptions.length > 0
                    ? moduleOptions.map((option) => option.label).join('、')
                    : '暂无模块信息'}
                </Descriptions.Item>
              </Descriptions>

              {activeTab === 'mcnDepartment' && selectedDepartment ? (
                <div className="permission-department-detail">
                  <div className="permission-department-detail__header">
                    <Button
                      icon={<ArrowLeftOutlined />}
                      onClick={() => {
                        setSelectedDepartment(null);
                        setDepartmentDetailTab('employee');
                      }}
                    >
                      返回部门列表
                    </Button>
                    <div className="permission-department-detail__meta">
                      <Title level={5} style={{ margin: 0 }}>
                        {selectedDepartment.name}
                      </Title>
                    </div>
                  </div>

                  <div className="permission-department-detail__tabs">
                    <Button
                      type={departmentDetailTab === 'employee' ? 'primary' : 'default'}
                      onClick={() => setDepartmentDetailTab('employee')}
                    >
                      员工权限管理
                    </Button>
                    <Button
                      type={departmentDetailTab === 'talent' ? 'primary' : 'default'}
                      onClick={() => setDepartmentDetailTab('talent')}
                    >
                      MCN 达人管理
                    </Button>
                  </div>

                  {departmentDetailTab === 'employee' ? (
                    <div className="permission-department-detail__section">
                      <div className="permission-table-toolbar permission-table-toolbar--inner">
                        <Title level={5} style={{ margin: 0 }}>
                          员工权限管理
                        </Title>
                        <Space>
                          <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() =>
                              handleOpenCreateMember('employee', {
                                id: selectedDepartment.departmentId,
                                name: selectedDepartment.name,
                              })
                            }
                          >
                            新增员工
                          </Button>
                          <Button icon={<UploadOutlined />} onClick={() => handleOpenImport('employee')}>
                            导入员工信息
                          </Button>
                        </Space>
                      </div>
                      {renderMemberTable('employee')}
                    </div>
                  ) : (
                    <div className="permission-department-detail__section">
                      <div className="permission-table-toolbar permission-table-toolbar--inner">
                        <Title level={5} style={{ margin: 0 }}>
                          MCN 达人管理
                        </Title>
                        <Space>
                          <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() =>
                              handleOpenCreateMember('talent', {
                                id: selectedDepartment.departmentId,
                                name: selectedDepartment.name,
                              })
                            }
                          >
                            新增达人
                          </Button>
                          <Button icon={<UploadOutlined />} onClick={() => handleOpenImport('talent')}>
                            导入达人信息
                          </Button>
                        </Space>
                      </div>
                      {renderMemberTable('talent')}
                    </div>
                  )}
                </div>
              ) : activeTab === 'mcnEmployee' && isDepartmentRole ? (
                // 部门账号的MCN员工管理
                <div className="permission-department-detail__section">
                  <div className="permission-table-toolbar">
                    <Title level={5} style={{ margin: 0 }}>
                      MCN 员工管理
                    </Title>
                    <Space>
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => handleOpenCreateMember('employee', resolvedImportDepartment)}
                      >
                        新增员工
                      </Button>
                      <Button icon={<UploadOutlined />} onClick={() => handleOpenImport('employee')}>
                        导入员工信息
                      </Button>
                    </Space>
                  </div>
                  {renderMemberTable('employee')}
                </div>
              ) : activeTab === 'mcnTalent' && isDepartmentRole ? (
                // 部门账号的MCN达人管理
                <div className="permission-department-detail__section">
                  <div className="permission-table-toolbar">
                    <Title level={5} style={{ margin: 0 }}>
                      MCN 达人管理
                    </Title>
                    <Space>
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => handleOpenCreateMember('talent', resolvedImportDepartment)}
                      >
                        新增达人
                      </Button>
                      <Button icon={<UploadOutlined />} onClick={() => handleOpenImport('talent')}>
                        导入达人信息
                      </Button>
                    </Space>
                  </div>
                  {renderMemberTable('talent')}
                </div>
              ) : (
                <>
                  <div className="permission-table-toolbar">
                    <Title level={5} style={{ margin: 0 }}>
                      {tableTitle}
                    </Title>
                    <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenCreateDepartment}>
                      添加部门
                    </Button>
                  </div>

                  {renderDepartmentTable()}
                </>
              )}
            </>
          ) : (
            <Result
              status="warning"
              title="权限数据缺失"
              subTitle="暂未获取到权限概览，请刷新重试或联系管理员。"
              extra={(
                <Button icon={<ReloadOutlined />} onClick={() => void loadOverview()}>
                  重新获取
                </Button>
              )}
            />
          )}
        </Card>
        <Modal
          open={createDepartmentModalVisible}
          title="添加部门"
          okText="确定"
          cancelText="取消"
          onCancel={handleCloseCreateDepartment}
          onOk={handleSubmitCreateDepartment}
          confirmLoading={createDepartmentSubmitting}
          destroyOnClose
        >
          <Form form={createDepartmentForm} layout="vertical">
            <Form.Item
              label="部门名称"
              name="name"
              rules={[{ required: true, message: '请输入部门名称' }, { max: 30, message: '名称长度需在 30 个字符以内' }]}
            >
              <Input placeholder="请输入部门名称" />
            </Form.Item>
            <Form.Item
              label="负责人手机号"
              name="phone"
              rules={[{ pattern: /^1\d{10}$/, message: '请输入有效的 11 位手机号' }]}
            >
              <Input placeholder="请输入负责人手机号（可选）" />
            </Form.Item>
            <Form.Item
              label="模块权限"
              name="modules"
              rules={[{ required: true, message: '请选择至少一个模块权限' }]}
            >
              <Checkbox.Group options={moduleOptions} style={{ display: 'flex', flexDirection: 'column', gap: 8 }} />
            </Form.Item>
          </Form>
        </Modal>
        <Modal
          open={createModalVisible}
          title={createContext === 'employee' ? '新增员工' : '新增达人'}
          okText="确定"
          cancelText="取消"
          onCancel={handleCloseCreateMember}
          onOk={handleSubmitCreateMember}
          confirmLoading={createSubmitting}
          destroyOnClose
        >
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            {createTargetDepartment?.id && (
              <Alert
                type="info"
                showIcon
                message={`所属部门：${createTargetDepartment.name}`}
                description={`部门 ID：${createTargetDepartment.id}`}
              />
            )}
            <Form form={createForm} layout="vertical">
              <Form.Item
                label={createContext === 'employee' ? '员工姓名' : '达人姓名'}
                name="name"
                rules={[
                  { required: true, message: createContext === 'employee' ? '请输入员工姓名' : '请输入达人姓名' },
                  { max: 30, message: '名称长度需在 30 个字符以内' },
                ]}
              >
                <Input placeholder={createContext === 'employee' ? '请输入员工姓名' : '请输入达人姓名'} />
              </Form.Item>
              <Form.Item
                label="手机号"
                name="phone"
                rules={[
                  { required: true, message: '请输入手机号' },
                  { pattern: /^1\d{10}$/, message: '请输入有效的 11 位手机号' },
                ]}
              >
                <Input placeholder="请输入手机号" />
              </Form.Item>
              <Form.Item
                label="模块权限"
                name="modules"
                rules={[{ required: true, message: '请选择至少一个模块权限' }]}
              >
                <Checkbox.Group
                  options={moduleOptions}
                  style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                />
              </Form.Item>
            </Form>
          </Space>
        </Modal>
        <Modal
          open={editModalVisible}
          title={editModalTitle}
          okText="确定"
          cancelText="取消"
          onCancel={handleCloseEditModal}
          onOk={handleSubmitEdit}
          confirmLoading={editSubmitting}
          destroyOnClose
        >
          <Form form={form} layout="vertical">
            <Form.Item
              label={editContext === 'department' ? '部门名称' : '姓名'}
              name="name"
              rules={[
                { required: true, message: editContext === 'department' ? '请输入部门名称' : '请输入姓名' },
                { max: 30, message: '名称长度需在 30 个字符以内' },
              ]}
            >
              <Input placeholder={editContext === 'department' ? '请输入部门名称' : '请输入姓名'} />
            </Form.Item>

            <Form.Item
              label={editContext === 'department' ? '负责人手机号' : '手机号'}
              name="phone"
              rules={[
                ...(editContext === 'department' ? [] : [{ required: true, message: '请输入手机号' }]),
                { pattern: /^1\d{10}$/, message: '请输入有效的 11 位手机号' },
              ]}
            >
              <Input placeholder={editContext === 'department' ? '请输入负责人手机号（可选）' : '请输入手机号'} />
            </Form.Item>

            <Form.Item
              label="模块权限"
              name="modules"
              rules={[{ required: true, message: '请选择至少一个模块权限' }]}
            >
              <Checkbox.Group
                options={moduleOptions}
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              />
            </Form.Item>
          </Form>
        </Modal>
        <Modal
          open={importModalVisible}
          title={importContext === 'employee' ? '导入员工信息' : '导入达人信息'}
          cancelText="取消"
          okText="确定"
          onCancel={handleCloseImport}
          onOk={handleConfirmImport}
          confirmLoading={importSubmitting}
          okButtonProps={{ disabled: !importFile || !resolvedMcnId || !resolvedImportDepartment.id }}
        >
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Typography.Paragraph>
              支持上传 Excel（.xls / .xlsx）文件导入{importContext === 'employee' ? '员工' : '达人'}信息。
            </Typography.Paragraph>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
              所属主体：{resolvedMcnId ?? '暂无主体 ID'}
            </Typography.Paragraph>
            <Typography.Paragraph type="secondary" style={{ marginTop: -8 }}>
              所属部门：{resolvedImportDepartment.id ? `${resolvedImportDepartment.name}（ID：${resolvedImportDepartment.id}）` : '请先选择部门'}
            </Typography.Paragraph>
            <Upload
              accept=".xls,.xlsx"
              maxCount={1}
              fileList={importFileList}
              beforeUpload={handleImportBeforeUpload}
              onRemove={() => {
                handleRemoveImportFile();
                return true;
              }}
            >
              <Button type="primary" icon={<UploadOutlined />}>
                {importFile ? '重新选择文件' : '选择文件上传'}
              </Button>
            </Upload>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
              文件模板可包含 ID、姓名、手机号等字段，上传后系统将进行格式校验。
            </Typography.Paragraph>
            <Alert
              type="info"
              showIcon
              message="上传说明"
              description="请确保 Excel 表头与系统字段一致，导入成功后将自动刷新列表。"
            />
          </Space>
        </Modal>
      </main>
    </div>
  );
};

export default PermissionManagementLanding;
