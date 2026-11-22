import { useState } from 'react';
import { MenuFoldOutlined, MenuUnfoldOutlined, DashboardOutlined, FileTextOutlined, LogoutOutlined, UserOutlined, SoundOutlined, CheckCircleOutlined, ReadOutlined, DownOutlined } from '@ant-design/icons';
import { Layout, Menu, Button, Avatar, Dropdown, Drawer, Grid, Breadcrumb } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
const { Header, Sider, Content } = Layout;
const pages = {
  '/learning-assessment': ['Báo cáo học tập', 'Báo cáo học tập', 'Theo dõi dữ liệu thực tế theo 7 Part; tự cập nhật khi có bài làm mới.'],
  '/': ['Tổng quan', 'Tổng quan hệ thống', 'Theo dõi hoạt động luyện thi và quản lý nội dung TOEIC tại một nơi.'],
  '/users': ['Người dùng', 'Quản lý người dùng', 'Tra cứu học viên, cập nhật thông tin và phân quyền tài khoản.'],
  '/tests': ['Đề luyện thi', 'Quản lý đề luyện thi', 'Xây dựng đề TOEIC, sắp xếp câu hỏi và thiết lập thời gian làm bài.'],
  '/test-attempts': ['Kết quả làm bài', 'Kết quả làm bài', 'Theo dõi lượt thi và xem chi tiết đáp án của từng người học.'],
  '/listening': ['Listening', 'Ngân hàng Listening', 'Quản lý câu hỏi nghe, hình ảnh và audio theo từng Part của bài thi TOEIC.'],
  '/questions': ['Reading', 'Ngân hàng Reading', 'Quản lý ngữ pháp, từ vựng và bài đọc theo cấu trúc TOEIC Reading.'],
};
const groups = [
  { type: 'group', label: 'Không gian làm việc', children: [ { key: '/', icon: <DashboardOutlined />, label: 'Tổng quan' }, { key: '/learning-assessment', icon: <ReadOutlined />, label: 'Báo cáo học tập' }, { key: '/users', icon: <UserOutlined />, label: 'Người dùng' }, { key: '/test-attempts', icon: <CheckCircleOutlined />, label: 'Kết quả làm bài' } ] },
  { type: 'group', label: 'Nội dung TOEIC', children: [ { key: '/tests', icon: <FileTextOutlined />, label: 'Đề luyện thi' }, { key: '/listening', icon: <SoundOutlined />, label: 'Listening' }, { key: '/questions', icon: <ReadOutlined />, label: 'Reading' } ] },
];
function storedUser() { try { return JSON.parse(localStorage.getItem('adminUser') || sessionStorage.getItem('adminUser') || '{}'); } catch { return {}; } }
export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const screens = Grid.useBreakpoint();
  const mobile = !screens.lg;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const page = pages[pathname] || pages['/'];
  const user = storedUser();
  const name = user.full_name || 'Quản trị viên';
  const logout = () => { for (const storage of [localStorage, sessionStorage]) { storage.removeItem('adminToken'); storage.removeItem('adminUser'); } navigate('/login', { replace: true }); };
  const sidebar = (compact = false) => <div className="sidebar-inner">
    <a className="admin-brand" href="/" onClick={e => { e.preventDefault(); navigate('/'); setMobileOpen(false); }}><span className="brand-symbol"><ReadOutlined /></span>{!compact && <span>TOEIC<span className="brand-subtitle">Quản trị hệ thống</span></span>}</a>
    <nav className="sidebar-navigation" aria-label="Điều hướng quản trị"><Menu theme="light" mode="inline" selectedKeys={[pathname]} items={compact ? groups.flatMap(g => g.children || [g]) : groups} onClick={({ key }) => { navigate(key); setMobileOpen(false); }} /></nav>
    <div className="sidebar-footer"><ReadOutlined />{!compact && <span>TOEIC Learning · Quản trị</span>}</div>
  </div>;
  return <Layout className="admin-shell">
    <a className="skip-link" href="#main-content">Chuyển đến nội dung</a>
    {!mobile && <Sider width={240} collapsedWidth={76} collapsed={collapsed} className="admin-sidebar" trigger={null}>{sidebar(collapsed)}</Sider>}
    <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} placement="left" width={280} styles={{ body: { padding: 0, background: '#f3f4f6' } }} title="Điều hướng">{sidebar()}</Drawer>
    <Layout className="admin-main">
      <Header className="admin-header"><div className="header-left"><Button type="text" aria-label="Đóng mở menu" aria-expanded={mobile ? mobileOpen : !collapsed} icon={collapsed || mobile ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} onClick={() => mobile ? setMobileOpen(true) : setCollapsed(!collapsed)} /><Breadcrumb items={[{ title: 'Không gian quản trị' }, { title: page[0] }]} /></div>
        <Dropdown trigger={['click']} menu={{ items: [{ key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', onClick: logout }] }}><button className="account-button" aria-label={`Tài khoản ${name}`}><Avatar size={30} style={{ background: '#e8ede9', color: '#527265' }} icon={<UserOutlined />} /><span className="account-copy"><strong>{name}</strong><small>Quản trị viên</small></span><DownOutlined /></button></Dropdown>
      </Header>
      <Content className="admin-content" id="main-content" tabIndex={-1}><section className="page-heading"><div><h1>{page[1]}</h1><p>{page[2]}</p></div></section><div className="page-body"><Outlet /></div><footer className="admin-footer"><span>TOEIC Learning</span><span>Không gian quản lý nội dung & học tập</span></footer></Content>
    </Layout>
  </Layout>;
}

