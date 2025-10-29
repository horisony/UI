import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, Form, message } from 'antd';
import { 
  DatabaseOutlined, 
  EditOutlined, 
  ShoppingOutlined, 
  UserOutlined 
} from '@ant-design/icons';
import logo3 from '../../../landing/3.png';
import logo5 from '../../../landing/5.png';
import logo6 from '../../../landing/6.png';
import logo7 from '../../../landing/7.png';
import logo8 from '../../../landing/8.png';
import logo10 from '../../../landing/10.png';
import logo11 from '../../../landing/11.png';
import logo12 from '../../../landing/12.png';
import './LandingPage.css';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const [form] = Form.useForm();
  const [isScrolled, setIsScrolled] = useState(false);
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);

  const products = [
    {
      key: 'ai-data',
      name: 'AI数据管家',
      icon: DatabaseOutlined,
      bgColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      description: 'AI数据管家是PLUSCO平台的核心数据分析工具，通过先进的机器学习和人工智能技术，为品牌方、MCN机构和达人提供全方位的数据洞察服务。系统实时追踪和分析全网内容数据、用户行为、趋势变化等关键指标，生成可视化报表和智能建议。帮助企业快速发现市场机会、优化内容策略、提升运营效率，让数据驱动商业决策，实现精准营销和高效增长。'
    },
    {
      key: 'ai-content',
      name: 'AI内容厨房',
      icon: EditOutlined,
      bgColor: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      description: 'AI内容厨房是专为内容创作者打造的一站式内容生产平台，集成了AI写作、图片生成、视频剪辑、创意策划等多项功能。平台基于大语言模型和生成式AI技术，能够快速生成各类营销文案、短视频脚本、社交媒体内容等。同时提供热门话题推荐、内容质量评估、多平台适配等智能化工具，帮助内容创作者提升创作效率和质量，打造爆款内容，实现内容价值的最大化。'
    },
    {
      key: 'ai-business',
      name: 'AI商务',
      icon: ShoppingOutlined,
      bgColor: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      description: 'AI商务是PLUSCO平台连接品牌、MCN和达人的智能商务协作系统，通过AI算法精准匹配最合适的合作机会。系统提供项目发布、达人筛选、合作洽谈、合同管理、效果追踪等全流程服务。基于大数据分析，智能推荐最佳匹配方案，自动生成合作建议书和报价方案，大幅提升商务对接效率。同时提供实时数据监控和效果分析，帮助各方优化合作策略，实现共赢发展。'
    },
    {
      key: 'ai-agent',
      name: 'AI经纪人',
      icon: UserOutlined,
      bgColor: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      description: 'AI经纪人是PLUSCO平台推出的智能虚拟助手，为品牌、MCN和达人提供24小时不间断的专业咨询服务。基于先进的自然语言处理技术，AI经纪人能够理解复杂业务需求，提供个性化的策略建议、市场分析、合作方案等专业服务。无论是内容策划、数据分析、商务合作还是运营优化，AI经纪人都能提供及时、专业、准确的指导，让每一位用户都能享受到VIP级别的专属服务体验。'
    }
  ];

  useEffect(() => {
    // 确保视频自动播放
    if (heroVideoRef.current) {
      heroVideoRef.current.play().catch(console.error);
    }

    // 添加滚动监听
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      // 当滚动超过第一屏（hero section）时显示半透明背景
      setIsScrolled(scrollY > windowHeight * 0.8);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const section = document.getElementById(sectionId);
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleRoleSelect = (role: string) => {
    navigate(`/login?loginType=${role}`);
  };

  const handleSubmit = async (values: any) => {
    try {
      console.log('提交信息:', values);
      message.success('信息提交成功！');
      form.resetFields();
    } catch (error) {
      message.error('提交失败，请重试');
    }
  };

  return (
    <div className="landing-page">
      {/* Header */}
      <header className={`landing-header ${isScrolled ? 'scrolled' : ''}`}>
        <div className="landing-header-content">
          <div className="landing-logo-section">
            <img src="/plusco_logo.png" alt="PLUSCO" className="landing-logo-img" />
            <span className="landing-logo-text">PLUSCO</span>
          </div>
          <nav className="landing-nav">
            <button className="landing-nav-item active" onClick={() => scrollToSection('hero')}>
              首页
            </button>
            <button className="landing-nav-item" onClick={() => scrollToSection('products')}>
              产品
            </button>
            <button className="landing-nav-item" onClick={() => scrollToSection('team')}>
              团队
            </button>
            <button className="landing-nav-item" onClick={() => scrollToSection('footer')}>
              联系
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="landing-content">
        {/* Hero Section */}
        <section className="hero-section" id="hero">
          {/* 背景视频 */}
          <video 
            ref={heroVideoRef}
            className="hero-video" 
            autoPlay 
            muted 
            loop 
            playsInline
          >
            <source src="/veo3bg.mp4" type="video/mp4" />
          </video>
          <div className="hero-content">
            <h1 className="hero-title">PLUSCO</h1>
            <p className="hero-subtitle">Give you a plus co-founder</p>
            <div className="role-cards-container">
              <div className="role-card" onClick={() => handleRoleSelect('brand')}>
                <span className="role-card-text">品牌</span>
              </div>
              <div className="role-card" onClick={() => handleRoleSelect('mcn')}>
                <span className="role-card-text">MCN</span>
              </div>
              <div className="role-card" onClick={() => handleRoleSelect('talent')}>
                <span className="role-card-text">达人</span>
              </div>
            </div>
          </div>
        </section>

        {/* Products Section */}
        <section className="products-section" id="products">
          <h2 className="products-title">我们的产品</h2>
          <div className="products-grid">
            {products.map((product) => {
              const IconComponent = product.icon;
              const isExpanded = expandedProduct === product.key;
              
              return (
                <div
                  key={product.key}
                  className={`product-card ${isExpanded ? 'expanded' : ''}`}
                  style={{ background: product.bgColor }}
                  onMouseEnter={() => setExpandedProduct(product.key)}
                  onMouseLeave={() => setExpandedProduct(null)}
                >
                  <div className="product-card-inner">
                    <div className="product-icon">
                      <IconComponent style={{ fontSize: 48, color: '#ffffff' }} />
                    </div>
                    <div className="product-name">{product.name}</div>
                    {isExpanded && (
                      <div className="product-description">{product.description}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Team Section */}
        <section className="team-section" id="team">
          <h2 className="team-title">我们的团队</h2>
          <div className="team-grid">
            <div className="team-member-card">
              <div className="team-member-avatar">
                <img src="/Flora.jpeg" alt="Flora" />
              </div>
              <h3 className="team-member-name">Flora</h3>
              <p className="team-member-subtitle">PLUSCO创始人&CEO</p>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">• 前字节跳动MCN及达人生态管理</p>
                  <p className="team-member-bio-line">• 联合国气候大会ESG中国青年代表</p>
                  <p className="team-member-bio-line">• 前上海袋走网络科技CEO</p>
                  <p className="team-member-bio-line">• 曾任上海投资战略委员会董助</p>
                  <p className="team-member-bio-line">• 曾任上海浦东人民广播电台主持人</p>
                </div>
              </div>
            </div>

            <div className="team-member-card">
              <div className="team-member-avatar">
                <img src="/Jett.png" alt="Jett" />
              </div>
              <h3 className="team-member-name">Jett</h3>
              <p className="team-member-subtitle">CTO</p>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">• 前Tiktok达人商家高级算法专家</p>
                  <p className="team-member-bio-line">• 前阿里巴巴搜索算法专家</p>
                  <p className="team-member-bio-line">• 前抖音推荐算法专家</p>
                  <p className="team-member-bio-line">• 数据驱动定义抖音优质内容供给标准</p>
                  <p className="team-member-bio-line">• 设计系统帮助百万达人成长跃迁</p>
                  <p className="team-member-bio-line">• 创新匹配算法大幅提升达人&商家收入</p>
                </div>
              </div>
            </div>

            <div className="team-member-card">
              <div className="team-member-avatar">
                <img src="/baoling.png" alt="Baoling" />
              </div>
              <h3 className="team-member-name">Baoling</h3>
              <p className="team-member-subtitle">CPO</p>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">• 前腾讯高级交互设计师</p>
                  <p className="team-member-bio-line">• 前智己汽车资深AI产品经理</p>
                  <p className="team-member-bio-line">• 得到新商学AI讲师</p>
                  <p className="team-member-bio-line">• 百度AIGC高级工程师认证</p>
                  <p className="team-member-bio-line">• 3个企业创新一等奖</p>
                  <p className="team-member-bio-line">• 发明专利AI生成高保真UI原型</p>
                </div>
              </div>
            </div>

            <div className="team-member-card">
              <div className="team-member-avatar">
                <img src="/Elian.png" alt="Elian" />
              </div>
              <h3 className="team-member-name">Elian</h3>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">前阶跃星辰后端研发工程师</p>
                  <p className="team-member-bio-line">大模型风控专家</p>
                  <p className="team-member-bio-line">智能体安全与风控负责人</p>
                  <p className="team-member-bio-line">风控中台的百万级数据管道架构</p>
                </div>
              </div>
            </div>

            <div className="team-member-card">
              <div className="team-member-avatar" style={{ background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' }}></div>
              <h3 className="team-member-name">陈静</h3>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">后端工程师</p>
                  <p className="team-member-bio-line">云架构专家</p>
                  <p className="team-member-bio-line">性能优化达人</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Partners Section */}
        <section className="partners-section" id="partners">
          <h2 className="partners-title">合作案例</h2>
          <div className="partners-grid">
            <div className="partner-logo">
              <img src={logo3} alt="Partner 3" />
            </div>
            <div className="partner-logo">
              <img src={logo5} alt="Partner 5" />
            </div>
            <div className="partner-logo">
              <img src={logo6} alt="Partner 6" />
            </div>
            <div className="partner-logo">
              <img src={logo7} alt="Partner 7" />
            </div>
            <div className="partner-logo">
              <img src={logo8} alt="Partner 8" />
            </div>
            <div className="partner-logo">
              <img src={logo10} alt="Partner 10" />
            </div>
            <div className="partner-logo">
              <img src={logo11} alt="Partner 11" />
            </div>
            <div className="partner-logo">
              <img src={logo12} alt="Partner 12" />
            </div>
          </div>
        </section>

        {/* Contact Form Section */}
        <section className="contact-form-section">
          <div className="contact-form-container">
            <h2 className="contact-form-title">提交信息</h2>
            <p className="contact-form-subtitle">留下您的联系方式，我们将为您提供专属服务</p>
            
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              className="contact-form"
            >
              <Form.Item
                name="name"
                label="姓名"
                rules={[{ required: true, message: '请输入您的姓名' }]}
              >
                <Input placeholder="请输入您的姓名" size="large" />
              </Form.Item>
              
              <Form.Item
                name="phone"
                label="手机号"
                rules={[
                  { required: true, message: '请输入手机号' },
                  { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
                ]}
              >
                <Input placeholder="请输入手机号" size="large" />
              </Form.Item>
              
              <Form.Item
                name="verificationCode"
                label="验证码"
                rules={[{ required: true, message: '请输入验证码' }]}
              >
                <div className="verification-code-container">
                  <Input placeholder="请输入验证码" size="large" />
                  <Button size="large" className="verification-code-button">
                    获取验证码
                  </Button>
                </div>
              </Form.Item>
              
              <Form.Item>
                <Button type="primary" htmlType="submit" size="large" className="submit-button">
                  提交信息
                </Button>
              </Form.Item>
            </Form>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer" id="footer">
        <div className="landing-footer-content">
          <p>&copy; 2025 PLUSCO. 版权所有.</p>
          <p>联系邮箱: contact@plusco.com</p>
          <p>地址: 中国 · 北京 · 朝阳区</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
