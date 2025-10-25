import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

interface CampaignFormData {
  campaignName: string;
  product: string;
  businessGoal: string;
  productDescription: string;
  priceType: 'cpm' | 'cpc' | 'fixed' | '';
  budget: string;
  influencerRequirement: string;
  influencerDescription: string;
  cooperator: string;
  expectedOrderDate: string;
  expectedPublishDate: string;
  isPublic: boolean;
}

interface LocationState {
  projectData?: {
    name?: string;
    target?: string;
    [key: string]: unknown;
  };
}

const initialFormState: CampaignFormData = {
  campaignName: '小米 SU7 发布会',
  product: '小米 SU7',
  businessGoal: '种类小米汽车生态的产品，于用户是建立起需求感与体验情景',
  productDescription: '',
  priceType: 'cpm',
  budget: 'Y8,000-12,000',
  influencerRequirement: '',
  influencerDescription: '',
  cooperator: '小Lin诺，春大人',
  expectedOrderDate: '2025-10-10',
  expectedPublishDate: '2025-10-12',
  isPublic: true,
};

const presetProductTags: ReadonlyArray<string> = [
  '汽车JS车机',
  '手机无线连接',
  '小米全生态链(车+手机)',
  '问域驾驶体验',
];

const defaultContentRequirements: ReadonlyArray<string> = [
  '形式：短视频/图文，30-60秒，真实自然传达',
  '风格：科技感，年轻化',
  '禁止：禁止点赞，低质内容，敷衍式操作',
];

const MarketingCampaign: React.FC = () => {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId?: string }>();
  const location = useLocation();
  const locationState = (location.state as LocationState | null) ?? null;

  const [formData, setFormData] = useState<CampaignFormData>(initialFormState);

  const handleDraftSave = () => {
    window.alert('草稿已暂存');
  };

  const handleVisibilityToggle = (value: boolean) => {
    handleInputChange('isPublic', value);
  };

  useEffect(() => {
    if (locationState?.projectData) {
      const { projectData } = locationState;
      setFormData((previous) => ({
        ...previous,
        campaignName:
          typeof projectData.name === 'string' && projectData.name.trim().length > 0
            ? projectData.name
            : previous.campaignName,
        businessGoal:
          typeof projectData.target === 'string' && projectData.target.trim().length > 0
            ? projectData.target
            : previous.businessGoal,
      }));
    }
  }, [locationState]);

  const handleInputChange = <K extends keyof CampaignFormData>(field: K, value: CampaignFormData[K]) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = () => {
    // eslint-disable-next-line no-console
    console.log('提交营销需求:', formData);

    if (projectId) {
      navigate(`/commercial/project/${projectId}`);
      return;
    }

    const newProjectId = Date.now().toString();
    window.alert('营销需求已提交！');
    navigate(`/commercial/project/${newProjectId}`);
  };

  const handleCancel = () => {
    navigate(-1);
  };

  return (
    <div style={styles.pageWrapper}>
      <div style={styles.pageContainer}>
        <div style={styles.headerBar}>
          <button type="button" style={styles.backLink} onClick={handleCancel}>
            <span style={styles.backIcon}>←</span>
            <span>返回上一页</span>
          </button>
          <div style={styles.headerTitles}>
            <h1 style={styles.headerTitle}>发起营销活动</h1>
            <p style={styles.headerDescription}>填写活动目标、预算与达人要求，帮助团队快速推进合作。</p>
          </div>
        </div>

        <div style={styles.formCard}>
          <div style={styles.sectionHeaderRow}>
            <h2 style={styles.sectionTitle}>基础信息</h2>
            <span style={styles.sectionSubtitle}>01</span>
          </div>
          <div style={styles.formGrid}>
            <div style={styles.fieldGroup}>
              <label style={styles.fieldLabel} htmlFor="campaignName">
                活动名称
              </label>
              <input
                id="campaignName"
                type="text"
                placeholder="小米 SU7 发布会"
                value={formData.campaignName}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  handleInputChange('campaignName', event.target.value)
                }
                style={styles.input}
              />
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.fieldLabel} htmlFor="product">
                活动产品
              </label>
              <input
                id="product"
                type="text"
                placeholder="小米 SU7"
                value={formData.product}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  handleInputChange('product', event.target.value)
                }
                style={styles.input}
              />
            </div>
            <div style={styles.fieldGroupFull}>
              <label style={styles.fieldLabel} htmlFor="businessGoal">
                需求目标
              </label>
              <textarea
                id="businessGoal"
                value={formData.businessGoal}
                onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
                  handleInputChange('businessGoal', event.target.value)
                }
                placeholder="种类小米汽车生态的产品，于用户是建立起需求感与体验情景"
                style={styles.textarea}
              />
            </div>
          </div>
        </div>

        <div style={styles.formCard}>
          <div style={styles.sectionHeaderRow}>
            <h2 style={styles.sectionTitle}>内容策略</h2>
            <span style={styles.sectionSubtitle}>02</span>
          </div>
          <div style={styles.formGrid}>
            <div style={styles.fieldGroupFull}>
              <label style={styles.fieldLabel} htmlFor="productDescription">
                产品核心点
              </label>
              <div style={styles.tagCloud}>
                {presetProductTags.map((tag) => (
                  <span key={tag} style={styles.tagPill}>
                    {tag}
                  </span>
                ))}
              </div>
              <textarea
                id="productDescription"
                value={formData.productDescription}
                onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
                  handleInputChange('productDescription', event.target.value)
                }
                placeholder="可补充产品亮点、竞品优势、体验场景等信息"
                style={styles.textarea}
              />
            </div>
            <div style={styles.fieldGroupFull}>
              <span style={styles.fieldLabel}>内容要求</span>
              <div style={styles.requirementsBox}>
                {defaultContentRequirements.map((item) => (
                  <div key={item} style={styles.requirementItem}>
                    • {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div style={styles.formCard}>
          <div style={styles.sectionHeaderRow}>
            <h2 style={styles.sectionTitle}>预算与排期</h2>
            <span style={styles.sectionSubtitle}>03</span>
          </div>
          <div style={styles.formGrid}>
            <div style={styles.fieldGroup}>
              <label style={styles.fieldLabel} htmlFor="priceType">
                报价形式
              </label>
              <select
                id="priceType"
                value={formData.priceType}
                onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                  handleInputChange('priceType', event.target.value as CampaignFormData['priceType'])
                }
                style={styles.select}
              >
                <option value="cpm">CPM</option>
                <option value="cpc">CPC</option>
                <option value="fixed">固定价格</option>
              </select>
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.fieldLabel} htmlFor="budget">
                活动预算
              </label>
              <input
                id="budget"
                type="text"
                placeholder="Y8,000-12,000"
                value={formData.budget}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  handleInputChange('budget', event.target.value)
                }
                style={styles.input}
              />
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.fieldLabel} htmlFor="expectedOrderDate">
                预计下单时间
              </label>
              <input
                id="expectedOrderDate"
                type="date"
                value={formData.expectedOrderDate}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  handleInputChange('expectedOrderDate', event.target.value)
                }
                style={styles.input}
              />
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.fieldLabel} htmlFor="expectedPublishDate">
                预计发布时间
              </label>
              <input
                id="expectedPublishDate"
                type="date"
                value={formData.expectedPublishDate}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  handleInputChange('expectedPublishDate', event.target.value)
                }
                style={styles.input}
              />
            </div>
          </div>
        </div>

        <div style={styles.formCard}>
          <div style={styles.sectionHeaderRow}>
            <h2 style={styles.sectionTitle}>达人招募</h2>
            <span style={styles.sectionSubtitle}>04</span>
          </div>
          <div style={styles.formGrid}>
            <div style={styles.fieldGroup}>
              <label style={styles.fieldLabel} htmlFor="influencerRequirement">
                博主筛选维度
              </label>
              <select
                id="influencerRequirement"
                value={formData.influencerRequirement}
                onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                  handleInputChange('influencerRequirement', event.target.value)
                }
                style={styles.select}
              >
                <option value="">请选择</option>
                <option value="粉丝数量">粉丝数量</option>
                <option value="互动率">互动率</option>
                <option value="垂直领域">垂直领域</option>
                <option value="地域要求">地域要求</option>
              </select>
            </div>
            <div style={styles.fieldGroupFull}>
              <label style={styles.fieldLabel} htmlFor="influencerDescription">
                博主需求描述
              </label>
              <textarea
                id="influencerDescription"
                value={formData.influencerDescription}
                onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
                  handleInputChange('influencerDescription', event.target.value)
                }
                placeholder="请描述对博主的具体要求，例如粉丝画像、内容风格、历史合作数据等"
                style={styles.textarea}
              />
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.fieldLabel} htmlFor="cooperator">
                参考达人
              </label>
              <input
                id="cooperator"
                type="text"
                placeholder="小Lin诺，春大人"
                value={formData.cooperator}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  handleInputChange('cooperator', event.target.value)
                }
                style={styles.input}
              />
            </div>
            <div style={styles.fieldGroup}>
              <span style={styles.fieldLabel}>招募方式</span>
              <div style={styles.toggleGroup}>
                <button
                  type="button"
                  style={{
                    ...styles.toggleOption,
                    ...(formData.isPublic ? styles.toggleOptionActive : {}),
                  }}
                  onClick={() => handleVisibilityToggle(true)}
                >
                  公开招募
                </button>
                <button
                  type="button"
                  style={{
                    ...styles.toggleOption,
                    ...(!formData.isPublic ? styles.toggleOptionActive : {}),
                  }}
                  onClick={() => handleVisibilityToggle(false)}
                >
                  定向合作
                </button>
              </div>
            </div>
          </div>
        </div>

        <div style={styles.actionBar}>
          <div style={styles.actionBarLeft}>
            <span style={styles.actionHint}>建议在正式提交前邀请关键成员共同 Review</span>
          </div>
          <div style={styles.actionBarRight}>
            <button type="button" style={styles.secondaryButton} onClick={handleCancel}>
              返回
            </button>
            <button type="button" style={styles.ghostButton} onClick={handleDraftSave}>
              保存草稿
            </button>
            <button type="button" style={styles.primaryButton} onClick={handleSubmit}>
              提交需求
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  pageWrapper: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #f5f7ff 0%, #eef2ff 100%)',
    padding: '32px 0 48px 0',
  },
  pageContainer: {
    maxWidth: '1080px',
    margin: '0 auto',
    padding: '0 24px',
  },
  headerBar: {
    background: '#fff',
    borderRadius: '24px',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '18px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 18px 30px rgba(15, 23, 42, 0.08)',
    marginBottom: '24px',
  },
  backLink: {
    alignSelf: 'flex-start',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    background: '#eff4ff',
    border: '1px solid #cbd5f5',
    color: '#2563eb',
    padding: '8px 14px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    letterSpacing: '0.4px',
  },
  backIcon: {
    fontSize: '14px',
    lineHeight: 1,
  },
  headerTitles: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    alignItems: 'center',
    textAlign: 'center',
  },
  headerTitle: {
    margin: 0,
    fontSize: '24px',
    fontWeight: 700,
    color: '#0f172a',
  },
  headerDescription: {
    margin: 0,
    fontSize: '13px',
    color: '#475569',
    lineHeight: 1.6,
  },
  formCard: {
    background: '#fff',
    borderRadius: '24px',
    padding: '30px',
    boxShadow: '0 20px 42px rgba(15, 23, 42, 0.09)',
    border: '1px solid #e2e8f0',
    marginBottom: '24px',
  },
  sectionHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '22px',
  },
  sectionTitle: {
    margin: 0,
    fontSize: '20px',
    fontWeight: 700,
    color: '#0f172a',
  },
  sectionSubtitle: {
    fontSize: '12px',
    color: '#94a3b8',
    border: '1px solid #e2e8f0',
    borderRadius: '999px',
    padding: '4px 10px',
    letterSpacing: '2px',
  },
  formGrid: {
    display: 'grid',
    gap: '18px',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    background: '#f8fafc',
    borderRadius: '18px',
    padding: '16px',
    border: '1px solid #e2e8f0',
  },
  fieldGroupFull: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    background: '#f8fafc',
    borderRadius: '18px',
    padding: '16px',
    border: '1px solid #e2e8f0',
    gridColumn: '1 / -1',
  },
  fieldLabel: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#334155',
    letterSpacing: '0.6px',
    textTransform: 'uppercase',
  },
  input: {
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1px solid #cbd5f5',
    fontSize: '14px',
    color: '#0f172a',
    background: '#fff',
    outline: 'none',
  },
  textarea: {
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1px solid #cbd5f5',
    fontSize: '14px',
    color: '#0f172a',
    background: '#fff',
    outline: 'none',
    minHeight: '120px',
    resize: 'vertical',
  },
  select: {
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1px solid #cbd5f5',
    fontSize: '14px',
    color: '#0f172a',
    background: '#fff',
    outline: 'none',
  },
  tagCloud: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  tagPill: {
    background: '#e0ebff',
    color: '#1d4ed8',
    borderRadius: '999px',
    padding: '6px 12px',
    fontSize: '12px',
    fontWeight: 600,
  },
  requirementsBox: {
    background: '#fff',
    borderRadius: '16px',
    border: '1px dashed #cbd5f5',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  requirementItem: {
    fontSize: '13px',
    color: '#334155',
  },
  toggleGroup: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
  },
  toggleOption: {
    padding: '10px 18px',
    borderRadius: '14px',
    border: '1px solid #cbd5f5',
    background: '#fff',
    color: '#475569',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  toggleOptionActive: {
    background: '#2563eb',
    borderColor: '#2563eb',
    color: '#fff',
    boxShadow: '0 12px 24px rgba(37, 99, 235, 0.25)',
  },
  actionBar: {
    background: '#fff',
    borderRadius: '24px',
    padding: '22px 28px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 20px 40px rgba(15, 23, 42, 0.08)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginTop: '32px',
  },
  actionBarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: '#475569',
    fontSize: '13px',
  },
  actionHint: {
    fontSize: '13px',
    color: '#64748b',
  },
  actionBarRight: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
  },
  secondaryButton: {
    background: 'transparent',
    border: '1px solid #cbd5f5',
    color: '#475569',
    borderRadius: '14px',
    padding: '10px 20px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  ghostButton: {
    background: 'transparent',
    border: 'none',
    color: '#2563eb',
    borderRadius: '14px',
    padding: '10px 20px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  primaryButton: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: '14px',
    padding: '12px 24px',
    fontSize: '14px',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 20px 32px rgba(37, 99, 235, 0.25)',
  },
};

export default MarketingCampaign;