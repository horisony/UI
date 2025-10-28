import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, Form, message } from 'antd';
import './LandingPage.css';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const [form] = Form.useForm();
  const [isScrolled, setIsScrolled] = useState(false);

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

        {/* Team Section */}
        <section className="team-section" id="team">
          <h2 className="team-title">我们的团队</h2>
          <div className="team-grid">
            <div className="team-member-card">
              <div className="team-member-avatar">
                <img src="/Flora.jpeg" alt="Flora" />
              </div>
              <h3 className="team-member-name">Flora</h3>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">PLUSCO创始人&CEO</p>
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
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">CTO</p>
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
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">CPO</p>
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
                  <p className="team-member-bio-line">运营经理</p>
                  <p className="team-member-bio-line">增长与营销</p>
                  <p className="team-member-bio-line">社区建设者</p>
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

            <div className="team-member-card">
              <div className="team-member-avatar" style={{ background: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' }}></div>
              <h3 className="team-member-name">赵伟</h3>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">数据科学家</p>
                  <p className="team-member-bio-line">AI与机器学习</p>
                  <p className="team-member-bio-line">算法研究员</p>
                </div>
              </div>
            </div>

            <div className="team-member-card">
              <div className="team-member-avatar" style={{ background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' }}></div>
              <h3 className="team-member-name">孙丽</h3>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">测试主管</p>
                  <p className="team-member-bio-line">质量保障专家</p>
                  <p className="team-member-bio-line">自动化测试</p>
                </div>
              </div>
            </div>

            <div className="team-member-card">
              <div className="team-member-avatar" style={{ background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' }}></div>
              <h3 className="team-member-name">周杰</h3>
              <div className="team-member-bio">
                <div className="team-member-bio-container">
                  <p className="team-member-bio-line">客户成功经理</p>
                  <p className="team-member-bio-line">客户关系专家</p>
                  <p className="team-member-bio-line">服务体验优化</p>
                </div>
              </div>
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
