import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Col, Collapse, Empty, Row, Select, Space, Spin, Statistic, Table, Tag, Typography } from 'antd';
import api from '../services/api';
import { createLiveReportStore } from './liveReportStore';
import './style.css';

const { Text } = Typography;
const states = {
  no_data: ['Chưa có dữ liệu', 'default'],
  insufficient_data: ['Chưa đủ dữ liệu', 'orange'],
  descriptive_history: ['Có thống kê lịch sử', 'blue'],
};
const percent = x => (!Number.isFinite(x) ? '—' : `${(x * 100).toFixed(1)}%`);
const date = x => (x ? new Date(x).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'Chưa có');

function Trend({ value }) {
  if (value?.status !== 'descriptive_comparison') return <Text type="secondary">—</Text>;
  const delta = value.delta_percentage_points;
  return (
    <div data-testid="between-attempt-trend">
      <Text strong>{percent(value.previous_rate)} → {percent(value.recent_rate)}</Text>
      <div style={{ fontSize: 12, color: delta > 0 ? '#15803d' : delta < 0 ? '#b91c1c' : '#64748b' }}>
        Lượt #{value.previous_attempt_id} → #{value.recent_attempt_id}
        {Number.isFinite(delta) ? ` (${delta > 0 ? '+' : ''}${delta.toFixed(1)} điểm phần trăm)` : ''}
      </div>
    </div>
  );
}

const historyColumns = [
  { title: 'Lượt', dataIndex: 'attempt_id', render: id => `#${id}`, width: 80 },
  { title: 'Thời gian nộp', dataIndex: 'end_time', render: date },
  { title: 'Đúng / Đã làm', render: (_, r) => `${r.correct} / ${r.answered} (Trống: ${r.unanswered})` },
  { title: 'Câu mới / Làm lại', render: (_, r) => `${r.first_answered} / ${r.repeat_answers}` },
  { title: 'Tỷ lệ đúng câu mới', render: (_, r) => percent(r.first_answered > 0 ? r.first_correct / r.first_answered : null) },
];

const columns = [
  { title: 'Part', dataIndex: 'part', render: n => <Text strong>Part {n}</Text>, width: 80 },
  { title: 'Số bài', dataIndex: 'attempt_count', width: 75 },
  { title: 'Đúng / Đã làm', render: (_, r) => `${r.correct} / ${r.answered}` },
  { title: 'Sai / Bỏ trống', render: (_, r) => `${r.incorrect} / ${r.unanswered}` },
  { title: 'Câu mới / làm lại', render: (_, r) => `${r.first_answers} / ${r.repeat_answers}` },
  { title: 'Tỷ lệ đúng', dataIndex: 'accuracy', render: percent },
  {
    title: 'Trạng thái',
    render: (_, r) =>
      r.ai?.v2_estimate?.ability_label ? (
        <Tag color={r.ai.v2_estimate.ability_level === 'good' ? 'green' : r.ai.v2_estimate.ability_level === 'needs_improvement' ? 'red' : 'blue'}>
          {r.ai.v2_estimate.ability_label}
        </Tag>
      ) : (
        <Tag color={states[r.evidence_status]?.[1]}>{states[r.evidence_status]?.[0] || 'Chưa đủ dữ liệu'}</Tag>
      ),
  },
  { title: 'Xu hướng', render: (_, r) => <Trend value={r.trend} /> },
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
    store.current = live;
    live.start();
    return () => {
      live.stop();
      store.current = null;
    };
  }, []);

  const { learners, selected, report, busy, error } = state;
  const order = report?.ai_ranking?.order_low_to_high || [];
  const strongest = order.length >= 2 ? order[order.length - 1] : null;
  const weakest = order.length >= 2 ? order[0] : null;

  return (
    <main className="assessment-page live-assessment">
      <Card size="small" data-testid="report-identity">
        <Row justify="space-between" align="middle" gutter={[12, 12]}>
          <Col>
            <Space wrap>
              <Text strong style={{ fontSize: 14 }}>
                {report ? report.learner.full_name || `Học viên #${report.learner.user_id}` : 'Hồ sơ học viên'}
              </Text>
              {report && (
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Mốc dữ liệu cập nhật: {date(report.source.as_of)} · Bài gần nhất: {date(report.source.last_completed_at)}
                </span>
              )}
            </Space>
          </Col>
          <Col>
            <Space wrap>
              <Select
                aria-label="Chọn người học"
                showSearch
                optionFilterProp="label"
                style={{ minWidth: 220 }}
                value={selected}
                onChange={id => store.current?.select(id)}
                options={learners.map(u => ({ value: u.user_id, label: u.full_name || `Học viên #${u.user_id}` }))}
              />
              <Button onClick={() => store.current?.reload()} loading={busy}>
                Tải lại
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {error && (
        <Alert
          data-testid="report-error"
          type="error"
          showIcon
          message="Không tải được báo cáo"
          description={`${error} Kiểm tra kết nối Backend cổng 3000 và quyền quản trị.`}
        />
      )}

      {!report ? (
        busy ? (
          <div className="report-loading"><Spin aria-label="Đang tải báo cáo" /></div>
        ) : (
          <Empty description={error ? 'Chưa tải được báo cáo' : 'Chưa có người học'} />
        )
      ) : (
        <>
          <Row gutter={[12, 12]} className="assessment-counts" data-testid="report-totals">
            <Col xs={12} md={6}>
              <Card size="small"><Statistic title="Bài hoàn tất" value={report.total.attempt_count} /></Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small"><Statistic title="Câu đã làm" value={report.total.answered} /></Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small">
                <Statistic
                  title="Đúng / Sai / Trống"
                  value={`${report.total.correct} / ${report.total.incorrect} / ${report.total.unanswered}`}
                />
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small">
                <div style={{ fontSize: 12, color: '#4b5563', marginBottom: 6 }}>Xếp hạng Part</div>
                {strongest && weakest ? (
                  <Space direction="vertical" size={4}>
                    <Tag color="green">Tốt nhất: Part {strongest.part}</Tag>
                    <Tag color="red">Cần ôn: Part {weakest.part}</Tag>
                  </Space>
                ) : (
                  <Text type="secondary" style={{ fontSize: 12 }}>Cần ≥ 2 Part đủ 10 câu mới</Text>
                )}
              </Card>
            </Col>
          </Row>

          <Card size="small" title="Gợi ý ôn tập (Quy tắc từ lịch sử)" data-testid="part-recommendations">
            {(report.recommendations || []).length ? (
              <Space direction="vertical" size={6} style={{ width: '100%' }}>
                {report.recommendations.map(step => (
                  <div key={`${step.part}-${step.action}`}>
                    <Tag color={step.action === 'review_part' ? 'red' : 'blue'}>Part {step.part}</Tag>
                    <Text strong>{step.title}</Text>
                    {step.reason && <Text type="secondary"> — {step.reason}</Text>}
                  </div>
                ))}
              </Space>
            ) : (
              <Text type="secondary">Chưa có gợi ý ôn tập.</Text>
            )}
          </Card>

          <Card size="small" title="Kết quả theo Part 1–7" data-testid="parts-table">
            <Table
              rowKey="part"
              size="small"
              pagination={false}
              dataSource={report.parts}
              columns={columns}
              scroll={{ x: 920 }}
              expandable={{
                rowExpandable: row => !!row.history_points?.length,
                expandedRowRender: row => (
                  <div data-testid={`history-part-${row.part}`}>
                    <Table rowKey="attempt_id" size="small" pagination={false} dataSource={row.history_points} columns={historyColumns} />
                  </div>
                ),
              }}
            />
          </Card>

          <Collapse
            className="assessment-technical"
            size="small"
            defaultActiveKey={['ai']}
            items={[
              {
                key: 'ai',
                label: 'Thông số kỹ thuật (LightGBM V2 & Learning Events)',
                children: (
                  <div data-testid="ai-technical-details">
                    {order.length >= 2 && (
                      <div style={{ marginBottom: 10 }}>
                        <Space wrap>
                          {order.map((item, idx) => (
                            <Tag key={item.part} color={idx === 0 ? 'red' : idx === order.length - 1 ? 'green' : 'default'}>
                              #{item.rank || idx + 1} Part {item.part}: {percent(item.probability)}
                            </Tag>
                          ))}
                        </Space>
                      </div>
                    )}
                    <Table
                      rowKey="part"
                      size="small"
                      pagination={false}
                      dataSource={report.parts}
                      scroll={{ x: 820 }}
                      columns={[
                        { title: 'Part', dataIndex: 'part', render: n => `Part ${n}`, width: 80 },
                        {
                          title: 'LightGBM V2',
                          render: (_, r) =>
                            Number.isFinite(r.ai?.v2_estimate?.probability) ? (
                              <span>
                                <Tag color="blue">{r.ai.v2_estimate.ability_label || 'LightGBM V2'}</Tag>{' '}
                                {percent(r.ai.v2_estimate.probability)} xác suất trả lời đúng
                              </span>
                            ) : (
                              <Text type="secondary">Chưa đủ ≥ 10 câu mới</Text>
                            ),
                        },
                        { title: 'Câu mới', render: (_, r) => `${r.first_answers} câu (${percent(r.first_accuracy)})` },
                        { title: 'Cập nhật', render: (_, r) => date(r.ai?.v2_estimate?.as_of) },
                        { title: 'Bản ghi V2 / V3', render: (_, r) => `V2: ${r.ai?.v2_forecasts || 0} · V3: ${r.ai?.v3_question_predictions || 0}` },
                      ]}
                    />
                    <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }} data-testid="events-table">
                      Learning Events: <strong>{report.learning_events.total}</strong>
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </>
      )}
    </main>
  );
}
