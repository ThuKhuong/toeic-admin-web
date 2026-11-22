import { useEffect, useRef, useState } from 'react';
import { Button, Empty, Grid, Image, Input, Space, Spin, Table, Tag, Tooltip } from 'antd';
import { DeleteOutlined, DownOutlined, LeftOutlined, RightOutlined, SearchOutlined, UpOutlined } from '@ant-design/icons';
import './Part3GroupList.css';
import { listeningGroupLabel } from '../utils/listeningGroupLabel';

const numberOf = (q, index) => q.source_question_number || q.order_in_test || index + 1;
const questionsOf = group => [...(group.questions || [])].sort((a, b) => numberOf(a, 0) - numberOf(b, 0));
const keyOf = group => group.material_id;

export default function Part3GroupList({ part = 3, groups, loading, resolveMediaUrl, onDelete, onPlay, importButton }) {
  const screens = Grid.useBreakpoint();
  const mobile = part === 4 && screens.md === false;
  const mobileGroups = useRef(new Map());
  const noun = part === 4 ? 'bài nói' : 'hội thoại';
  const title = part === 4 ? 'Bài nói' : 'Hội thoại';
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const activeAudio = useRef(null);
  useEffect(() => () => activeAudio.current?.pause(), []);
  useEffect(() => {
    setPage(1);
    setExpanded([]);
    activeAudio.current?.pause();
  }, [groups]);
  const query = search.trim().toLocaleLowerCase('vi');
  const filtered = groups.filter(group => [listeningGroupLabel(group, part), ...questionsOf(group).map(q => `${numberOf(q, 0)} ${q.question_text}`)].join(' ').toLocaleLowerCase('vi').includes(query));
  const toggle = group => {
    activeAudio.current?.pause();
    setExpanded(previous => previous.includes(keyOf(group)) ? [] : [keyOf(group)]);
  };
  const navigateGroup = index => {
    const group = filtered[index];
    if (!group) return;
    activeAudio.current?.pause();
    setExpanded([keyOf(group)]);
    requestAnimationFrame(() => mobileGroups.current.get(keyOf(group))?.scrollIntoView({ block: 'start', behavior: 'instant' }));
  };
  const play = event => {
    onPlay();
    if (activeAudio.current !== event.currentTarget) activeAudio.current?.pause();
    activeAudio.current = event.currentTarget;
  };
  useEffect(() => { activeAudio.current?.pause(); }, [mobile]);
  const renderDetail = group => {
        const questions = questionsOf(group);
        const images = [...new Set(questions.map(q => q.image_url).filter(Boolean))];
        return <div className="part3-list__detail">
          {images.length > 0 && <div className="part3-list__images">{images.map(url => <Image key={url} src={resolveMediaUrl(url)} alt={`Hình minh họa ${listeningGroupLabel(group, part)}`} />)}</div>}
          <div className="part3-list__questions">{questions.map((q, i) => <article className="part3-list__question" key={q.question_id}>
            <div className="part3-list__question-heading"><span>Câu {numberOf(q, i)}</span><span className="part3-list__key">Đáp án {q.correct_answer}</span></div>
            <p>{q.question_text}</p>
            <div className="part3-list__choices">{q.choices?.map(choice => <div key={choice.choice_label} className={`part3-list__choice${choice.choice_label === q.correct_answer ? ' is-correct' : ''}`}><strong>{choice.choice_label}</strong><span>{choice.choice_text}</span></div>)}</div>
            {q.explanation && <details className="part3-list__explanation"><summary>Lời giải & bản dịch</summary><div>{q.explanation}</div></details>}
          </article>)}</div>
          {group.transcript && <details className="part3-list__transcript"><summary>{part === 4 ? 'Nội dung bài nói' : 'Lời thoại hội thoại'}</summary><div>{group.transcript}</div></details>}
        </div>;
  };
  const columns = [
    { title: part === 4 ? 'Nhóm câu hỏi' : title, key: 'title', render: (_, group) => <div className="part3-list__title"><Button type="link" onClick={() => toggle(group)}>{listeningGroupLabel(group, part)}</Button><span>{group.questions?.length || 0} câu{group.questions?.some(q => q.image_url) ? ' · Có hình minh họa' : ''}</span></div> },
    { title: 'Đáp án', key: 'answers', width: 200, render: (_, group) => <div className="part3-list__answers">{questionsOf(group).map((q, i) => <Tag key={q.question_id} color="green">{numberOf(q, i)}: {q.correct_answer}</Tag>)}</div> },
    { title: `Nghe ${noun}`, key: 'audio', width: 265, render: (_, group) => group.audio_url ? <audio className="part3-list__audio" controls preload="none" src={resolveMediaUrl(group.audio_url)} aria-label={`Audio ${listeningGroupLabel(group, part)}`} onPlay={play} /> : <Tag color="red">Thiếu audio</Tag> },
    { title: 'Thao tác', key: 'actions', width: 110, align: 'right', render: (_, group) => {
      const open = expanded.includes(keyOf(group));
      const locked = !!(group.test_id || group.questions?.some(q => q.test_id));
      return <Space size={2}>
        <Tooltip title={open ? 'Thu gọn' : 'Xem 3 câu hỏi'}><Button size="small" type="text" aria-label={open ? `Thu gọn ${noun}` : 'Xem câu hỏi'} aria-expanded={open} icon={open ? <UpOutlined /> : <DownOutlined />} onClick={() => toggle(group)} /></Tooltip>
        <Tooltip title={locked ? 'Nhóm có câu hỏi đang dùng trong đề thi' : `Xóa ${noun}`}><span><Button size="small" type="text" danger disabled={locked} aria-label={`Xóa ${noun}`} icon={<DeleteOutlined />} onClick={() => onDelete(group)} /></span></Tooltip>
      </Space>;
    } },
  ];
  return <div className="part3-list">
    <div className="part3-list__toolbar"><div className="part3-list__summary"><strong>{title} Part {part}</strong><span>{groups.length} {noun} · {groups.reduce((sum, g) => sum + (g.questions?.length || 0), 0)} câu hỏi</span></div><Input allowClear prefix={<SearchOutlined />} placeholder={`Tìm ${noun}, nội dung hoặc số câu`} aria-label={`Tìm câu hỏi Part ${part}`} value={search} onChange={event => { activeAudio.current?.pause(); setSearch(event.target.value); setPage(1); setExpanded([]); }} />{importButton}</div>
    {mobile ? <Spin spinning={loading}>
      <div className="part4-mobile" aria-label="Các nhóm câu hỏi Part 4">
        {!filtered.length && <Empty description={query ? 'Không tìm thấy bài nói phù hợp.' : 'Chưa có bài nói. Nhập Excel cùng audio và ảnh để bắt đầu.'} />}
        {filtered.map((group, index) => {
          const open = expanded.includes(keyOf(group));
          const locked = !!(group.test_id || group.questions?.some(q => q.test_id));
          const label = listeningGroupLabel(group, part);
          return <section className={`part4-mobile__group${open ? ' is-open' : ''}`} key={keyOf(group)} ref={node => { if (node) mobileGroups.current.set(keyOf(group), node); else mobileGroups.current.delete(keyOf(group)); }}>
            <div className="part4-mobile__player">
              <button className="part4-mobile__toggle" aria-expanded={open} aria-controls={`part4-group-${keyOf(group)}`} onClick={() => toggle(group)}>
                <span><strong>{label}</strong><small>{group.questions?.length || 0} câu hỏi{group.questions?.some(q => q.image_url) ? ' · Có hình minh họa' : ''}</small></span>
                {open ? <UpOutlined /> : <DownOutlined />}
              </button>
              {open && (group.audio_url ? <audio key={group.audio_url} controls preload="none" src={resolveMediaUrl(group.audio_url)} aria-label={`Audio ${label}`} onPlay={play} /> : <Tag color="red">Thiếu audio</Tag>)}
            </div>
            {open && <div id={`part4-group-${keyOf(group)}`} className="part4-mobile__body">
              {renderDetail(group)}
              <nav className="part4-mobile__navigation" aria-label="Chuyển nhóm câu hỏi">
                <Button icon={<LeftOutlined />} disabled={index === 0} onClick={() => navigateGroup(index - 1)}>Nhóm trước</Button>
                <Button disabled={index === filtered.length - 1} onClick={() => navigateGroup(index + 1)}>Nhóm tiếp <RightOutlined /></Button>
              </nav>
              <div className="part4-mobile__footer"><span>Nhóm {index + 1}/{filtered.length}</span><Tooltip title={locked ? 'Nhóm có câu hỏi đang dùng trong đề thi' : 'Xóa nhóm câu hỏi'}><Button type="text" danger disabled={locked} icon={<DeleteOutlined />} onClick={() => onDelete(group)}>Xóa nhóm</Button></Tooltip></div>
            </div>}
          </section>;
        })}
      </div>
    </Spin> : <Table size="small" rowKey={keyOf} columns={columns} dataSource={filtered} loading={loading} scroll={{ x: 830 }}
      pagination={{ current: page, pageSize, pageSizeOptions: [10, 20, 50], onChange: (value, nextSize) => { setPage(nextSize === pageSize ? value : 1); setPageSize(nextSize); setExpanded([]); activeAudio.current?.pause(); }, showSizeChanger: true, hideOnSinglePage: false, locale: { items_per_page: '/ trang' }, showTotal: total => `${total} ${noun}` }}
      locale={{ emptyText: query ? `Không tìm thấy ${noun} phù hợp.` : `Chưa có ${noun}. Nhập Excel cùng audio và ảnh để bắt đầu.` }}
      expandable={{ showExpandColumn: false, expandedRowKeys: expanded, expandedRowRender: renderDetail }} />}
  </div>;
}
