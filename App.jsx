import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Activity, ArrowDown, ArrowUp, Check, ChevronDown, Copy, Cpu, Menu,
  MessageSquare, Plus, Search, ShieldCheck, Sparkles,
  Trash2, WandSparkles, X, Zap,
} from 'lucide-react';
import { makeId, readConversations, writeConversations } from './lib/storage.js';

const SUGGESTIONS = [
  { icon: WandSparkles, title: 'ایده‌پردازی و خلاقیت', prompt: 'برای یک کسب‌وکار آنلاین کوچک، ۱۰ ایده خلاقانه و قابل اجرا پیشنهاد بده.' },
  { icon: Cpu, title: 'برنامه‌نویسی', prompt: 'مثل یک مهندس نرم‌افزار باتجربه کمکم کن یک پروژه را اصولی طراحی کنم.' },
  { icon: MessageSquare, title: 'نوشتن و تولید محتوا', prompt: 'یک متن حرفه‌ای، جذاب و روان برای معرفی یک محصول بنویس.' },
  { icon: Zap, title: 'یادگیری سریع', prompt: 'یک موضوع پیچیده را ساده، مرحله‌به‌مرحله و با مثال به من آموزش بده.' },
];

function makeConversation() {
  return { id: makeId(), title: 'گفت‌وگوی جدید', messages: [], updatedAt: Date.now() };
}

function shortTitle(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 32 ? `${clean.slice(0, 32).trim()}…` : clean;
}

function formatTime(timestamp) {
  try {
    return new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp));
  } catch { return ''; }
}

function MessageContent({ content }) {
  return (
    <div className="markdown-body" dir="auto">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
          pre: ({ children }) => <pre dir="ltr">{children}</pre>,
          code: ({ children, className }) => <code className={className} dir="ltr">{children}</code>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function MessageRow({ message, onCopy }) {
  const assistant = message.role === 'assistant';
  return (
    <article className={`message-row ${assistant ? 'assistant-row' : 'user-row'}`}>
      <div className={`message-avatar ${assistant ? 'assistant-avatar' : 'user-avatar'}`}>
        {assistant ? <Sparkles size={17} /> : <span>ش</span>}
      </div>
      <div className="message-content-wrap">
        <div className="message-meta">
          <span className="message-author">{assistant ? 'همیار' : 'شما'}</span>
          <span className="message-time">{formatTime(message.createdAt)}</span>
        </div>
        <div className={`message-bubble ${assistant ? 'assistant-bubble' : 'user-bubble'}`}>
          {assistant ? <MessageContent content={message.content} /> : <p>{message.content}</p>}
        </div>
        {assistant && (
          <div className="message-actions">
            <button type="button" className="icon-button tiny" onClick={() => onCopy(message.content)} aria-label="کپی پاسخ" title="کپی پاسخ">
              <Copy size={14} /><span>کپی پاسخ</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default function App() {
  const initialConversations = useMemo(() => readConversations(), []);
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState(initialConversations[0]?.id || '');
  const [message, setMessage] = useState('');
  const [model, setModel] = useState('auto');
  const [models, setModels] = useState([{ id: 'auto', name: 'انتخاب خودکار مدل' }]);
  const [apiConfigured, setApiConfigured] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);

  const activeConversation = conversations.find((item) => item.id === activeId) || null;
  const activeMessages = activeConversation?.messages || [];
  const filteredConversations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('fa');
    return [...conversations]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .filter((item) => !query || item.title.toLocaleLowerCase('fa').includes(query));
  }, [conversations, search]);

  useEffect(() => {
    if (!activeId && conversations.length === 0) {
      const fresh = makeConversation();
      setConversations([fresh]);
      setActiveId(fresh.id);
    } else if (activeId && !conversations.some((item) => item.id === activeId) && conversations.length) {
      setActiveId(conversations[0].id);
    }
  }, [activeId, conversations]);

  useEffect(() => { writeConversations(conversations); }, [conversations]);

  useEffect(() => {
    fetch('/api/health')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data) setApiConfigured(Boolean(data.configured)); })
      .catch(() => setApiConfigured(false));

    fetch('/api/models')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (Array.isArray(data?.models) && data.models.length) setModels(data.models);
        if (data?.defaultModel) setModel(data.defaultModel);
        if (typeof data?.configured === 'boolean') setApiConfigured(data.configured);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeMessages.length, sending]);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 180)}px`;
  }, [message]);

  function createNewChat() {
    const fresh = makeConversation();
    setConversations((previous) => [fresh, ...previous].slice(0, 15));
    setActiveId(fresh.id);
    setMessage('');
    setError('');
    setMobileSidebarOpen(false);
    setTimeout(() => textareaRef.current?.focus(), 50);
  }

  function deleteConversation(event, id) {
    event.stopPropagation();
    setConversations((previous) => previous.filter((item) => item.id !== id));
    if (activeId === id) {
      const next = conversations.find((item) => item.id !== id);
      if (next) setActiveId(next.id);
      else {
        const fresh = makeConversation();
        setConversations((previous) => [fresh, ...previous.filter((item) => item.id !== id)]);
        setActiveId(fresh.id);
      }
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setError('کپی خودکار در این مرورگر در دسترس نیست.');
    }
  }

  async function sendMessage(value = message) {
    const content = value.trim();
    if (!content || sending) return;

    let conversation = conversations.find((item) => item.id === activeId);
    if (!conversation) {
      conversation = makeConversation();
      setConversations((previous) => [conversation, ...previous].slice(0, 15));
      setActiveId(conversation.id);
    }

    const userMessage = { id: makeId(), role: 'user', content, createdAt: Date.now() };
    const nextMessages = [...conversation.messages, userMessage];
    const title = conversation.messages.length === 0 ? shortTitle(content) : conversation.title;
    setConversations((previous) => previous.map((item) => item.id === conversation.id
      ? { ...item, title, messages: nextMessages, updatedAt: Date.now() }
      : item));
    setMessage('');
    setError('');
    setSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: nextMessages.slice(-24).map(({ role, content: text }) => ({ role, content: text })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error?.message || 'ارسال پیام با خطا روبه‌رو شد.');
      const answer = typeof data.reply === 'string' ? data.reply.trim() : '';
      if (!answer) throw new Error('پاسخی دریافت نشد؛ دوباره تلاش کن.');
      const assistantMessage = { id: makeId(), role: 'assistant', content: answer, createdAt: Date.now(), model: data.model || model };
      setConversations((previous) => previous.map((item) => item.id === conversation.id
        ? { ...item, messages: [...nextMessages, assistantMessage], updatedAt: Date.now() }
        : item));
    } catch (sendError) {
      setError(sendError.message || 'ارتباط با سرور برقرار نشد.');
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  }

  function handleComposerKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      sendMessage();
    }
  }

  const currentModelName = models.find((item) => item.id === model)?.name || model;

  return (
    <div className="app-shell" dir="rtl">
      <aside className={`sidebar ${mobileSidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <a className="brand" href="/" aria-label="همیار AI - صفحه اصلی">
            <div className="brand-mark"><Sparkles size={21} strokeWidth={2.2} /></div>
            <div className="brand-copy"><strong>همیار <span>AI</span></strong><small>همراه هوشمند تو</small></div>
          </a>
          <button type="button" className="icon-button close-sidebar" onClick={() => setMobileSidebarOpen(false)} aria-label="بستن منو"><X size={19} /></button>
        </div>

        <button type="button" className="new-chat-button" onClick={createNewChat}>
          <Plus size={18} /><span>گفت‌وگوی جدید</span>
        </button>

        <div className="sidebar-section-label"><span>فضای کاری</span></div>
        <div className="sidebar-search">
          <Search size={16} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجو در گفتگوها" aria-label="جست‌وجو در گفتگوها" />
          {search && <button type="button" onClick={() => setSearch('')} aria-label="پاک کردن جست‌وجو"><X size={14} /></button>}
        </div>

        <div className="history-heading"><span>گفت‌وگوهای اخیر</span><span className="history-count">{conversations.length}</span></div>
        <div className="conversation-list">
          {filteredConversations.length === 0 ? (
            <div className="empty-history">گفت‌وگویی پیدا نشد.</div>
          ) : filteredConversations.map((item) => (
            <div key={item.id} className={`conversation-item ${item.id === activeId ? 'conversation-active' : ''}`}>
              <button type="button" className="conversation-select" onClick={() => { setActiveId(item.id); setMobileSidebarOpen(false); setError(''); }}>
                <MessageSquare size={16} className="conversation-icon" />
                <span className="conversation-title">{item.title}</span>
              </button>
              <button type="button" className="conversation-delete" onClick={(event) => deleteConversation(event, item.id)} aria-label="حذف گفتگو"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <div className="privacy-icon"><ShieldCheck size={17} /></div>
            <div><strong>حریم خصوصی</strong><p>کلید هوش مصنوعی روی سرور می‌ماند.</p></div>
          </div>
          <div className="profile-row">
            <div className="profile-avatar">H</div>
            <div className="profile-copy"><strong>کاربر مهمان</strong><span>نسخه آزمایشی</span></div>
            <span className="profile-status" title="ذخیره گفتگوها روی همین مرورگر" />
          </div>
        </div>
      </aside>

      {mobileSidebarOpen && <button type="button" className="mobile-scrim" onClick={() => setMobileSidebarOpen(false)} aria-label="بستن منو" />}

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-leading">
            <button type="button" className="icon-button mobile-menu-button" onClick={() => setMobileSidebarOpen(true)} aria-label="باز کردن منو"><Menu size={20} /></button>
            <div className="page-context"><span className="context-eyebrow">فضای هوش مصنوعی</span><strong>{activeConversation?.title || 'گفت‌وگوی جدید'}</strong></div>
          </div>
          <div className="topbar-actions">
            <div className={`connection-pill ${apiConfigured ? 'connected' : apiConfigured === false ? 'not-configured' : ''}`}>
              <span className="connection-dot" />
              <span>{apiConfigured === null ? 'در حال بررسی' : apiConfigured ? 'آماده اتصال' : 'نیازمند تنظیم API'}</span>
            </div>
            <div className="model-picker-wrap">
              <button type="button" className="model-picker" onClick={() => setModelMenuOpen((value) => !value)} aria-expanded={modelMenuOpen}>
                <span className="model-picker-icon"><Cpu size={15} /></span>
                <span>{currentModelName}</span>
                <ChevronDown size={14} />
              </button>
              {modelMenuOpen && (
                <>
                  <button className="menu-backdrop" onClick={() => setModelMenuOpen(false)} aria-label="بستن فهرست مدل‌ها" />
                  <div className="model-menu">
                    <div className="model-menu-title">انتخاب مدل هوش مصنوعی</div>
                    {models.map((item) => (
                      <button key={item.id} type="button" className={`model-option ${model === item.id ? 'model-option-active' : ''}`} onClick={() => { setModel(item.id); setModelMenuOpen(false); }}>
                        <span><Cpu size={15} />{item.name}</span>
                        {model === item.id && <Check size={15} />}
                      </button>
                    ))}
                    <p>گزینه خودکار، مدل در دسترس را انتخاب می‌کند.</p>
                  </div>
                </>
              )}
            </div>
            <button type="button" className="icon-button top-new-chat" onClick={createNewChat} title="گفت‌وگوی جدید" aria-label="گفت‌وگوی جدید"><Plus size={19} /></button>
          </div>
        </header>

        <div className="workspace">
          <div className={`conversation-stage ${activeMessages.length ? 'has-messages' : 'welcome-stage'}`}>
            {activeMessages.length === 0 ? (
              <div className="welcome-content">
                <div className="hero-emblem-wrap"><div className="hero-emblem"><Sparkles size={29} /></div><span className="hero-orbit orbit-one" /><span className="hero-orbit orbit-two" /></div>
                <div className="hero-kicker"><span className="kicker-line" /> دستیار هوشمند فارسی <span className="kicker-line" /></div>
                <h1>سلام، من <span>همیار</span> هستم.</h1>
                <p className="hero-subtitle">برای فکر کردن، یاد گرفتن و ساختن؛ از همین‌جا شروع کنیم.</p>
                <div className="suggestion-grid">
                  {SUGGESTIONS.map(({ icon: Icon, title, prompt }) => (
                    <button key={title} type="button" className="suggestion-card" onClick={() => sendMessage(prompt)}>
                      <span className="suggestion-icon"><Icon size={18} /></span>
                      <span className="suggestion-title">{title}</span>
                      <span className="suggestion-arrow"><ArrowDown size={15} /></span>
                    </button>
                  ))}
                </div>
                <div className="hero-footnote"><ShieldCheck size={14} /> پاسخ‌ها با هوش مصنوعی تولید می‌شوند؛ اطلاعات مهم را بررسی کن.</div>
              </div>
            ) : (
              <div className="messages-container">
                <div className="messages-topline"><span className="messages-topic"><Sparkles size={14} /> گفت‌وگو با همیار</span><span className="messages-divider" /></div>
                {activeMessages.map((item) => <MessageRow key={item.id} message={item} onCopy={copyText} />)}
                {sending && (
                  <article className="message-row assistant-row typing-row">
                    <div className="message-avatar assistant-avatar"><Sparkles size={17} /></div>
                    <div className="message-content-wrap"><div className="message-meta"><span className="message-author">همیار</span><span className="message-time">در حال فکر کردن</span></div><div className="typing-bubble"><span /><span /><span /></div></div>
                  </article>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          <div className="composer-area">
            {error && <div className="error-banner" role="alert"><Activity size={16} /><span>{error}</span><button type="button" onClick={() => setError('')} aria-label="بستن پیام خطا"><X size={15} /></button></div>}
            <div className="composer-card">
              <textarea
                ref={textareaRef}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder="هر چیزی که در ذهن داری، اینجا بنویس..."
                rows={1}
                maxLength={8000}
                aria-label="پیام شما به همیار"
              />
              <div className="composer-toolbar">
                <div className="composer-hints"><span className="hint-chip"><Sparkles size={13} /> پاسخ هوشمند</span><span className="hint-divider" /><span className="keyboard-hint">Enter برای ارسال · Shift + Enter برای خط جدید</span></div>
                <div className="composer-controls">
                  <span className="char-counter">{message.length > 0 ? `${message.length.toLocaleString('fa-IR')}/۸۰۰۰` : ''}</span>
                  <button type="button" className="send-button" onClick={() => sendMessage()} disabled={!message.trim() || sending} aria-label="ارسال پیام">
                    {sending ? <span className="send-spinner" /> : <ArrowUp size={19} />}
                    <span>ارسال</span>
                  </button>
                </div>
              </div>
            </div>
            <div className="composer-disclaimer">همیار ممکن است اشتباه کند. برای تصمیم‌های مهم، پاسخ‌ها را بررسی کن.</div>
          </div>
        </div>
      </main>
      {copied && <div className="copy-toast"><Check size={15} /> متن کپی شد</div>}
    </div>
  );
}
