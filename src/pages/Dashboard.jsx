import { createElement, useEffect, useState } from 'react';
import { Alert, Button, Skeleton, Statistic, Table, Tag } from 'antd';
import { UserOutlined, FileTextOutlined, ReadOutlined, ArrowRightOutlined, ReloadOutlined, SoundOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../services';

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  async function refresh() { setLoading(true); setError(''); try { setData(await adminService.getDashboardStats()); } catch { setError('Không tải được thống kê. Vui lòng thử lại.'); } finally { setLoading(false); } }
  useEffect(() => { refresh(); }, []);
  const metrics = [ ['Người học', data?.stats?.students, '/users', UserOutlined], ['Đề luyện thi', data?.stats?.tests, '/tests', FileTextOutlined], ['Câu hỏi', data?.stats?.questions, '/questions', ReadOutlined] ];
  return <div className="dashboard">
    {error && <Alert type="error" message={error} showIcon action={<Button size="small" onClick={refresh}>Thử lại</Button>} />}
    <div className="section-toolbar"><h2>Tổng quan dữ liệu</h2><Button icon={<ReloadOutlined />} loading={loading} onClick={refresh}>Làm mới</Button></div>
    <div className="overview-metrics">{metrics.map(([title, value, route, Icon]) => <div className="overview-metric" key={title}>
      <div className="overview-metric-label"><span>{title}</span>{createElement(Icon)}</div>
      {loading ? <Skeleton.Input active size="small" /> : <Statistic value={error ? '—' : value ?? '—'} />}
      <button className="metric-link" onClick={() => navigate(route)}>Xem chi tiết <ArrowRightOutlined /></button>
    </div>)}</div>
    <div className="overview-columns">
      <section className="activity-panel" aria-label="Hoạt động học tập">
        <div className="section-toolbar"><h2>Hoạt động học tập</h2><Button type="text" size="small" onClick={() => navigate('/test-attempts')}>Xem tất cả <ArrowRightOutlined /></Button></div>
        <div className="today-summary">
          <div className="today-metric"><span><UserOutlined /> Người luyện thi hôm nay</span><strong>{loading || error ? '—' : data?.quickStats?.activeToday ?? '—'}</strong></div>
          <div className="today-metric"><span><CheckCircleOutlined /> Bài hoàn thành hôm nay</span><strong>{loading || error ? '—' : data?.quickStats?.testsCompletedToday ?? '—'}</strong></div>
        </div>
        <Table loading={loading} rowKey="key" pagination={false} scroll={{ x: 500 }} dataSource={error ? [] : data?.recentActivity ?? []} locale={{ emptyText: error ? 'Chưa tải được hoạt động' : 'Chưa có lượt thi hoàn tất' }} columns={[{ title: 'Hoạt động gần đây', dataIndex: 'action' }, { title: 'Người học', dataIndex: 'user' }, { title: 'Thời gian', dataIndex: 'time', width: 125 }]} />
      </section>
      <section aria-label="Quản lý nội dung">
        <div className="section-toolbar"><h2>Ngân hàng nội dung</h2><span className="muted">7 phần thi TOEIC</span></div>
        <div className="resource-list">{[['Listening', 'Part 1–4', 'Hình ảnh, hội thoại và bài nói', '/listening', SoundOutlined], ['Reading', 'Part 5–7', 'Ngữ pháp, điền từ và đọc hiểu', '/questions', ReadOutlined], ['Đề luyện thi', 'Quản lý đề', 'Tạo đề và sắp xếp câu hỏi', '/tests', FileTextOutlined]].map(([title, tag, text, route, Icon]) => <button key={title} className="resource-card" onClick={() => navigate(route)}><span className="resource-icon">{createElement(Icon)}</span><div><strong>{title}</strong><Tag>{tag}</Tag><p>{text}</p></div><ArrowRightOutlined /></button>)}</div>
        <div className="overview-note">Theo dõi kết quả theo từng Part trong báo cáo học tập.<br /><Button type="link" onClick={() => navigate('/learning-assessment')}>Mở báo cáo học tập <ArrowRightOutlined /></Button></div>
      </section>
    </div>
  </div>;
}
