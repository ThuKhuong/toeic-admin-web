import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Col, Collapse, Descriptions, Empty, Row, Select, Space, Spin, Statistic, Table, Tag, Typography } from 'antd';
import api from '../services/api';
import { createLiveReportStore } from './liveReportStore';
import './style.css';

const { Paragraph, Text } = Typography;
const states = {
  no_data: ['Chưa có dữ liệu', 'default'],
  insufficient_data: ['Chưa đủ dữ liệu', 'orange'],
  descriptive_history: ['Có thống kê lịch sử', 'blue'],
};
const percent = x => !Number.isFinite(x) ? '—' : `${(x * 100).toFixed(1)}%`;
const date = x => x ? new Date(x).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) + ' (UTC+7)' : 'Chưa có';
function Trend({ value }) {
  if (value?.status !== 'descriptive_comparison') return <Text type="secondary">Chưa đủ hai lượt có câu mới để so sánh</Text>;
  const delta = value.delta_percentage_points;
  return <div data-testid="between-attempt-trend">
    <div>Lượt #{value.previous_attempt_id} → #{value.recent_attempt_id}: {percent(value.previous_rate)} → {percent(value.recent_rate)}</div>
    <div>{Number.isFinite(delta) ? `${delta > 0 ? '+' : ''}${delta.toFixed(1)} điểm phần trăm` : 'Chưa tính chênh lệch'}</div>
    <Text type="secondary">{value.limitation || 'So sánh kết quả câu mới giữa các lượt; chưa chuẩn hóa độ khó đề.'}</Text>
    {value.small_sample && <div><Tag color="orange">Mẫu nhỏ</Tag></div>}
  </div>;
}
const historyColumns = [
  { title: 'Lượt', dataIndex: 'attempt_id', render: id => `#${id}` },
  { title: 'Hoàn tất', dataIndex: 'end_time', render: date },
  { title: 'Đã trả lời', dataIndex: 'answered' },
  { title: 'Đúng / sai / trống', render: (_, r) => `${r.correct} / ${r.incorrect} / ${r.unanswered}` },
  { title: 'Câu mới / làm lại', render: (_, r) => `${r.first_answered} / ${r.repeat_answers}` },
  { title: 'Tỷ lệ đúng câu mới', render: (_, r) => percent(r.first_answered > 0 ? r.first_correct / r.first_answered : null) },
];
const columns = [
  { title: 'Part', dataIndex: 'part', render: n => `Part ${n}` },
  { title: 'Đã trả lời / đã phát', render: (_, r) => `${r.answered} / ${r.presented}` },
  { title: 'Đúng', dataIndex: 'correct' }, { title: 'Sai', dataIndex: 'incorrect' },
  { title: 'Bỏ trống', dataIndex: 'unanswered' }, { title: 'Số bài', dataIndex: 'attempt_count' },
  { title: 'Câu mới / làm lại', render: (_, r) => `${r.first_answers} / ${r.repeat_answers}` },
  { title: 'Tỷ lệ đúng', dataIndex: 'accuracy', render: percent },
  { title: 'Lịch sử', render: (_, r) => <Tag color={states[r.evidence_status]?.[1]}>{states[r.evidence_status]?.[0] || 'Chưa đủ dữ liệu'}</Tag> },
  { title: 'Xu hướng kết quả', render: (_, r) => <Trend value={r.trend} /> },
];

export default function LiveAssessmentApp() {
  const [state, setState] = useState({ learners: [], selected: null, report: null, busy: true, error: '' });
  const store = useRef(null);
  useEffect(() => {
    const live = createLiveReportStore({
      request: (path, signal) => api.get(`/admin/learning-reports${path}`, { signal, timeout: 8000 }),
      onState: setState,
      getSession: () => localStorage.getItem('adminToken') || sessionStorage.getItem('adminToken') || '',
      visible: () => document.visibilityState !== 'hidden',
      subscribe: callback => {
        document.addEventListener('visibilitychange', callback);
        window.addEventListener('focus', callback);
        window.addEventListener('storage', callback);
        return () => {
          document.removeEventListener('visibilitychange', callback);
          window.removeEventListener('focus', callback);
          window.removeEventListener('storage', callback);
        };
      },
    });
    store.current = live; live.start();
    return () => { live.stop(); store.current = null; };
  }, []);
  const { learners, selected, report, busy, error } = state;
  return <main className="assessment-page live-assessment">
    <Alert showIcon type="info" message="Hồ sơ luyện tập theo 7 Part TOEIC"
      description="Đọc dữ liệu thực tế và tự cập nhật khoảng 10 giây khi đang mở. Kết quả đã làm, xu hướng, ước lượng AI và gợi ý theo quy tắc được trình bày riêng. Chưa đủ kiểm định để kết luận Part mạnh/yếu bằng AI." />
    <Space wrap className="assessment-toolbar">
      <Text>Người học</Text>
      <Select aria-label="Chọn người học" showSearch optionFilterProp="label" style={{ minWidth: 240 }}
        value={selected} onChange={id => store.current?.select(id)}
        options={learners.map(u => ({ value: u.user_id, label: u.full_name || `Học viên #${u.user_id}` }))} />
      <Button onClick={() => store.current?.reload()} loading={busy}>Tải lại</Button>
      {busy && report && <Text type="secondary">Đang cập nhật…</Text>}
    </Space>
    {error && <Alert data-testid="report-error" type="error" showIcon message="Không tải được báo cáo"
      description={`${error} Kiểm tra backend 3000 và đăng nhập quản trị. Dữ liệu lỗi không được hiển thị thành số 0.`} />}
    {!report ? busy ? <div className="report-loading"><Spin aria-label="Đang tải báo cáo" /></div>
      : <Empty description={error ? 'Chưa tải được báo cáo' : 'Chưa có người học'} /> : <>
      <Card size="small" data-testid="report-identity"><Descriptions size="small" column={1} items={[
        { key: 'learner', label: 'Người học', children: report.learner.full_name || `Học viên #${report.learner.user_id}` },
        { key: 'source', label: 'Nguồn', children: `${report.source.database} · đọc trực tiếp` },
        { key: 'asof', label: 'Mốc dữ liệu cập nhật', children: date(report.source.as_of) },
        { key: 'completed', label: 'Bài hoàn tất gần nhất', children: date(report.source.last_completed_at) },
        { key: 'event', label: 'Sự kiện nhận gần nhất', children: date(report.source.last_event_received_at) },
      ]} /></Card>
      <Row gutter={[12, 12]} className="assessment-counts" data-testid="report-totals">
        {[
          ['Bài đã hoàn tất', report.total.attempt_count], ['Câu đã trả lời', report.total.answered],
          ['Đúng / sai', `${report.total.correct} / ${report.total.incorrect}`], ['Bỏ trống', report.total.unanswered],
        ].map(([title, value]) => <Col xs={12} md={6} key={title}><Card><Statistic title={title} value={value} /></Card></Col>)}
      </Row>
      <Card title="Kết quả thực tế TOEIC Part 1–7 · Thống kê" data-testid="parts-table">
        <Table rowKey="part" size="small" pagination={false} dataSource={report.parts} columns={columns} scroll={{ x: 1450 }}
          expandable={{ rowExpandable: row => !!row.history_points?.length, expandedRowRender: row => <div data-testid={`history-part-${row.part}`}>
            <Paragraph>Lịch sử từng lượt đã hoàn tất · Part {row.part}</Paragraph>
            <Table rowKey="attempt_id" size="small" pagination={false} dataSource={row.history_points} columns={historyColumns} scroll={{ x: 850 }} />
            <Paragraph type="secondary">Các mốc là kết quả thống kê của từng lượt. Làm lại câu đã gặp hoặc đổi độ khó đề có thể ảnh hưởng kết quả; chưa coi mọi mức tăng là tiến bộ năng lực.</Paragraph>
          </div> }} />
        <Paragraph type="secondary">Tỷ lệ đúng = đúng / câu trả lời hợp lệ. Câu mới là lần trả lời đầu theo ID và nội dung câu; câu tương đương khác ID có thể chưa được nhận diện. Thống kê đáp án chỉ tính bài đã hoàn tất.</Paragraph>
        <Paragraph type="secondary">“Chưa đủ dữ liệu” khi chưa có {report.policy.display_minimum_first_answers} câu trả lời lần đầu trong Part. Đây là ngưỡng hiển thị, không chứng nhận đủ bằng chứng đánh giá năng lực. Part chưa làm không bị coi là yếu.</Paragraph>
      </Card>
      <Card title="Gợi ý luyện tập · Quy tắc từ lịch sử" data-testid="part-recommendations">
        {(report.recommendations || []).length ? report.recommendations.map(step => <Paragraph key={`${step.part}-${step.action}`}>
          <strong>Part {step.part}: {step.title}</strong>{step.reason && <> — {step.reason}</>}
        </Paragraph>) : <Paragraph>Chưa có gợi ý đủ căn cứ. Hãy bổ sung bài làm ở các Part chưa được đo.</Paragraph>}
        <Paragraph type="secondary">Gợi ý dùng quy tắc và bằng chứng kết quả đã làm, không phải mô hình đề xuất đã huấn luyện. Part chưa làm không bị coi là yếu; chưa bật nhãn mạnh/yếu bằng AI.</Paragraph>
      </Card>
      <Collapse className="assessment-technical" items={[{ key: 'ai', label: 'Ước lượng AI thử nghiệm và bằng chứng kỹ thuật', children: <div data-testid="ai-technical-details">
        <Alert showIcon type="warning" message="Chưa đủ kiểm định đánh giá năng lực bằng AI"
          description="LightGBM V2 ước lượng khả năng trả lời đúng theo Part cho lượt tiếp theo. Xác suất này không phải điểm năng lực, mức thành thạo hoặc điểm TOEIC. Báo cáo chỉ đọc dự đoán đã lưu, không gọi mô hình khi tải lại." />
        <Table rowKey="part" size="small" pagination={false} dataSource={report.parts} scroll={{ x: 950 }} columns={[
          { title: 'Part', dataIndex: 'part', render: n => `Part ${n}` },
          { title: 'Ước lượng V2 đã lưu', render: (_, r) => Number.isFinite(r.ai?.v2_estimate?.probability)
            ? <div><Tag color="purple">AI thử nghiệm · chưa đủ kiểm định</Tag><div>{percent(r.ai.v2_estimate.probability)} xác suất trả lời đúng</div></div>
            : <Text type="secondary">Chưa có ước lượng hợp lệ</Text> },
          { title: 'Mốc lịch sử dùng dự đoán', render: (_, r) => date(r.ai?.v2_estimate?.as_of) },
          { title: 'Thời điểm lưu', render: (_, r) => date(r.ai?.v2_estimate?.recorded_at) },
          { title: 'Bản ghi phục vụ kiểm định', render: (_, r) => `V2: ${r.ai?.v2_forecasts || 0} · V3: ${r.ai?.v3_question_predictions || 0}` },
        ]} />
        <Paragraph type="secondary">V3 được giữ làm bằng chứng nghiên cứu. Số dự đoán đã lưu không đo độ tin cậy hay năng lực của người học. Các Part có thể có cutoff khác nhau; xem mốc riêng từng dòng.</Paragraph>
      </div> }]} />
      <Card title={`Learning Events đã lưu · ${report.learning_events.total}`} data-testid="events-table">
        <Table rowKey="event_type" size="small" pagination={false}
          dataSource={Object.entries(report.learning_events.by_type).map(([event_type, count]) => ({ event_type, count }))}
          columns={[{ title: 'Loại tương tác', dataIndex: 'event_type' }, { title: 'Số sự kiện', dataIndex: 'count' }]} />
        <Paragraph type="secondary">Gồm sự kiện đã nhận của đúng người học, kể cả bài đang làm và bài học từ vựng; không dùng events làm nhãn đúng/sai. Sự kiện còn lưu trên thiết bị chưa xuất hiện ở đây.</Paragraph>
      </Card>
      <Card title="Giới hạn dữ liệu">
        {report.limitations.map(text => <Paragraph key={text}>{text}</Paragraph>)}
        <Paragraph type="secondary">Snapshot không hợp lệ: {report.diagnostics.invalid_snapshots} · Đáp án không hợp lệ: {report.diagnostics.invalid_answers} · Dự đoán không qua kiểm tra cơ bản: {report.diagnostics.rejected_prediction_records}.</Paragraph>
      </Card>
    </>}
  </main>;
}
