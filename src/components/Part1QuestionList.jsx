import { useEffect, useRef, useState } from 'react';
import { AutoComplete, Button, Image, Modal, Input, Popconfirm, Space, Table, Tag, Typography, message } from 'antd';
import './Part1QuestionList.css';
import api from '../services/api';

export default function Part1QuestionList({ questions, loading, resolveMediaUrl, onDelete, onPlay, onRefresh, part = 1 }) {
  const [selected, setSelected] = useState([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignName, setAssignName] = useState('');
  const [sources, setSources] = useState([]);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const activeAudio = useRef(null);
  useEffect(() => () => { activeAudio.current?.pause(); }, []);
  const filtered = questions.filter(q =>
    `${q.question_id} ${q.source_question_number || q.order_in_test || ''} ${q.explanation || ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const columns = [
    { title: 'Câu hỏi', key: 'question', width: 115, render: (_, q) => <div><strong>Câu {q.source_question_number || q.order_in_test || '—'}</strong></div> },
    ...(part === 1 ? [{ title: 'Hình ảnh', key: 'image', width: 170, render: (_, q) => q.image_url ? <Image src={resolveMediaUrl(q.image_url)} alt={`Ảnh câu ${q.source_question_number || q.order_in_test || q.question_id}`} width={140} height={88} style={{ objectFit: 'contain', borderRadius: 6, background: '#f3f5f6' }} /> : <Tag color="error">Thiếu ảnh</Tag> }] : []),
    { title: 'Bộ đề', dataIndex: 'source_set', key: 'source_set', width: 170, render: value => value || <span className="part1-list__muted">Chưa phân bộ</span> },
    { title: 'Bài nghe', key: 'audio', width: 280, render: (_, q) => q.audio_url ? <audio controls preload="none" src={resolveMediaUrl(q.audio_url)} aria-label={`Bài nghe câu ${q.source_question_number || q.order_in_test || q.question_id}`} onPlay={e => { onPlay(); if (activeAudio.current && activeAudio.current !== e.currentTarget) activeAudio.current.pause(); activeAudio.current = e.currentTarget; }} onError={() => message.error('Không thể tải bài nghe. Vui lòng kiểm tra file audio.')} /> : <Tag color="error">Thiếu audio</Tag> },
    { title: 'Đáp án', key: 'answer', width: 85, align: 'center', render: (_, q) => <Tag color="green">{q.correct_answer || '—'}</Tag> },
    { title: 'Lời thoại / bản dịch', key: 'explanation', width: 190, render: (_, q) => q.explanation?.trim() ? <Button type="link" onClick={() => setExpanded(prev => prev.includes(q.question_id) ? prev.filter(id => id !== q.question_id) : [...prev, q.question_id])}>{expanded.includes(q.question_id) ? 'Thu gọn lời giải' : 'Xem lời giải & bản dịch'}</Button> : <span className="part1-list__muted">Chưa có lời giải</span> },
    { title: '', key: 'action', width: 70, align: 'right', render: (_, q) => <Popconfirm title="Xóa câu hỏi này?" description="Câu hỏi sẽ bị xóa khỏi ngân hàng Listening." okText="Xóa" cancelText="Hủy" disabled={!!q.test_id} onConfirm={() => onDelete(q.question_id, part)}><Button danger size="small" disabled={!!q.test_id} title={q.test_id ? 'Câu hỏi đang được sử dụng trong đề thi' : 'Xóa câu hỏi'}>Xóa</Button></Popconfirm> },
  ];
  return <div className="part1-list">
    <div className="part1-list__heading"><div><Typography.Title level={5} style={{ margin: 0 }}>Danh sách câu hỏi Part {part}</Typography.Title></div><Tag color="cyan">{part === 1 ? 'Photographs' : 'Question & Response'}</Tag></div>
    <Space wrap className="part1-list__filters">
      <Input.Search allowClear placeholder="Tìm mã câu, lời thoại hoặc bản dịch" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} style={{ width: 300, maxWidth: '100%' }} />
      <Button disabled={!selected.length} onClick={async () => { setAssignOpen(true); try { setSources(await api.get('/admin/listening/source-sets')); } catch { message.error('Không thể tải bộ đề'); } }}>Gán bộ đề ({selected.length})</Button>
      <span className="part1-list__muted">{filtered.length} câu phù hợp</span>
    </Space>
    <Table rowSelection={{ selectedRowKeys: selected, onChange: setSelected }} size="small" rowKey="question_id" dataSource={filtered} columns={columns} loading={loading} scroll={{ x: part === 1 ? 950 : 780 }}
      pagination={{ current: page, pageSize, pageSizeOptions: [10, 20, 50], showSizeChanger: true, hideOnSinglePage: false, locale: { items_per_page: '/ trang' }, onChange: (nextPage, nextSize) => { setPage(nextSize === pageSize ? nextPage : 1); setPageSize(nextSize); setExpanded([]); activeAudio.current?.pause(); }, showTotal: total => `${total} câu hỏi` }}
      expandable={{ expandedRowKeys: expanded, onExpandedRowsChange: setExpanded, showExpandColumn: false, expandedRowRender: q => <div className="part1-list__explanation"><strong>Lời thoại, bản dịch và lời giải · Câu {q.source_question_number || q.order_in_test || q.question_id}</strong><div>{q.explanation}</div></div> }}
      locale={{ emptyText: questions.length ? 'Không tìm thấy câu phù hợp.' : `Chưa có câu hỏi Part ${part}. Nhập Excel và audio${part === 1 ? ', ảnh' : ''} để bắt đầu.` }} />
    <Modal title="Gán các câu đã chọn vào bộ đề" open={assignOpen} onCancel={() => { if(!saving) setAssignOpen(false); }} okText="Gán bộ đề" cancelText="Hủy" confirmLoading={saving} okButtonProps={{ disabled: !assignName.trim() }} onOk={async () => {
      setSaving(true);
      try { await api.post('/admin/listening/source-sets/assign', { question_ids: selected, source_set: assignName }); setSelected([]); setAssignOpen(false); message.success('Đã gán bộ đề'); onRefresh?.(); }
      catch(e) { message.error(e.message); } finally { setSaving(false); }
    }}><p>Đã chọn {selected.length} câu. Giữ nguyên số câu, audio và lời giải.</p><AutoComplete style={{ width: '100%' }} value={assignName} onChange={setAssignName} options={sources.map(value => ({ value }))} placeholder="Chọn hoặc nhập tên bộ đề" /></Modal>
  </div>;
}
