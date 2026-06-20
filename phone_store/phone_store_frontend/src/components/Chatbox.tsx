import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axiosClient from '../utils/axiosClient';
import { FiMessageSquare, FiX, FiSend, FiRefreshCw, FiCpu } from 'react-icons/fi';
import '../styles/Chatbox.css';

interface Message {
  sender: 'user' | 'bot';
  text: string;
  isStreaming?: boolean;
}

interface HistoryItem {
  role: 'user' | 'model';
  content: string;
}

const MAX_HISTORY = 6;

const Chatbox = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { sender: 'bot', text: 'Xin chào! Mình là trợ lý AI của cửa hàng. Mình có thể giúp gì cho bạn hôm nay?' }
  ]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  if (location.pathname.startsWith('/admin') || location.pathname === '/login' || location.pathname === '/register') {
    return null;
  }

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    await processMessage(input.trim());
  };

  const handleSendQuick = async (text: string) => {
    if (loading) return;
    await processMessage(text);
  };

  const handleReset = () => {
    setMessages([{ sender: 'bot', text: 'Cuộc hội thoại đã được làm mới! Mình có thể giúp gì cho bạn?' }]);
    setHistory([]);
    setInput('');
  };

  const processMessage = async (userMessage: string) => {
    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setInput('');
    setLoading(true);

    setMessages(prev => [...prev, { sender: 'bot', text: '', isStreaming: true }]);

    const currentHistory = history.slice(-MAX_HISTORY);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
        },
        body: JSON.stringify({
          message: userMessage,
          history: currentHistory,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Stream không khả dụng');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data:')) {
            const data = line.slice(5).trim();
            if (data) {
              fullText += data;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { sender: 'bot', text: fullText, isStreaming: true };
                return updated;
              });
            }
          }
        }
      }

      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { sender: 'bot', text: fullText, isStreaming: false };
        return updated;
      });

      setHistory(prev => [
        ...prev.slice(-(MAX_HISTORY - 2)),
        { role: 'user', content: userMessage },
        { role: 'model', content: fullText },
      ]);

    } catch (streamError) {
      console.warn('Stream thất bại, dùng fallback POST:', streamError);
      try {
        const res = await axiosClient.post('/chat', {
          message: userMessage,
          history: currentHistory,
        });
        const botReply = res.data.reply || 'Xin lỗi, tôi không thể xử lý yêu cầu lúc này.';
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { sender: 'bot', text: botReply, isStreaming: false };
          return updated;
        });
        setHistory(prev => [
          ...prev.slice(-(MAX_HISTORY - 2)),
          { role: 'user', content: userMessage },
          { role: 'model', content: botReply },
        ]);
      } catch (error) {
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { sender: 'bot', text: 'Xin lỗi, máy chủ AI đang bận. Vui lòng thử lại sau!', isStreaming: false };
          return updated;
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const renderInline = (line: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    const regex = /(\*\*(.*?)\*\*|`(.*?)`|\[MUA:\s*(\d+)\s*\]|\[IMG:\s*(.*?)\s*\])/gi;
    let lastIndex = 0;
    let match;
    let key = 0;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(<span key={key++}>{line.slice(lastIndex, match.index)}</span>);
      }
      if (match[2] !== undefined) {
        parts.push(<strong key={key++}>{match[2]}</strong>);
      } else if (match[3] !== undefined) {
        parts.push(
          <code key={key++} className="cb-inline-code">
            {match[3]}
          </code>
        );
      } else if (match[4] !== undefined) {
        const productId = match[4];
        parts.push(
          <button
            key={key++}
            className="btn-buy-chat"
            onClick={() => navigate(`/product/${productId}`)}
          >
            Mua ngay
          </button>
        );
      } else if (match[5] !== undefined) {
        const imgUrl = match[5];
        parts.push(
          <div key={key++} className="chat-product-img">
            <img src={imgUrl} alt="product" />
          </div>
        );
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) {
      parts.push(<span key={key++}>{line.slice(lastIndex)}</span>);
    }
    return parts;
  };

  const formatText = (text: string): React.ReactNode => {
    const lines = text.split('\n');
    const nodes: React.ReactNode[] = [];
    let listItems: React.ReactNode[] = [];
    let orderedItems: React.ReactNode[] = [];
    let key = 0;

    const flushList = () => {
      if (listItems.length > 0) {
        nodes.push(<ul key={key++} className="cb-list-disc">{listItems}</ul>);
        listItems = [];
      }
    };
    const flushOrdered = () => {
      if (orderedItems.length > 0) {
        nodes.push(<ol key={key++} className="cb-list-decimal">{orderedItems}</ol>);
        orderedItems = [];
      }
    };

    for (const line of lines) {
      if (/^[-*]\s/.test(line)) {
        flushOrdered();
        listItems.push(<li key={key++} className="cb-mb-2">{renderInline(line.slice(2))}</li>);
        continue;
      }
      const numMatch = line.match(/^(\d+)\.\s(.*)/);
      if (numMatch) {
        flushList();
        orderedItems.push(<li key={key++} className="cb-mb-2">{renderInline(numMatch[2])}</li>);
        continue;
      }
      if (line.trim() === '') {
        flushList();
        flushOrdered();
        nodes.push(<br key={key++} />);
        continue;
      }
      flushList();
      flushOrdered();
      nodes.push(<p key={key++} className="cb-my-2">{renderInline(line)}</p>);
    }
    flushList();
    flushOrdered();
    return <>{nodes}</>;
  };

  return (
    <div className="chatbox-wrapper">
      {!isOpen && (
        <button className="chatbox-toggle" onClick={() => setIsOpen(true)}>
          <FiMessageSquare />
        </button>
      )}

      {isOpen && (
        <div className="chatbox-container">
          <div className="chatbox-header">
            <div className="chatbox-title">
              <span className="bot-avatar"><FiCpu size={20} /></span>
              <div>
                <h3>Phone Store AI</h3>
                <p>Luôn sẵn sàng hỗ trợ</p>
              </div>
            </div>
            <div className="cb-flex-center-6">
              {history.length > 0 && (
                <button
                  className="close-btn cb-text-muted"
                  onClick={handleReset}
                  title="Xóa lịch sử hội thoại"
                >
                  <FiRefreshCw />
                </button>
              )}
              <button className="close-btn" onClick={() => setIsOpen(false)}>
                <FiX />
              </button>
            </div>
          </div>

          <div className="chatbox-messages">
            {messages.map((msg: Message, index: number) => (
              <div key={index} className={`message-row ${msg.sender}`}>
                {msg.sender === 'bot' && <span className="msg-avatar"><FiCpu size={16} /></span>}
                <div className={`message-bubble ${msg.isStreaming ? 'streaming' : ''}`}>
                  {msg.isStreaming && msg.text === '' ? (
                    <>
                      <span className="dot"></span>
                      <span className="dot"></span>
                      <span className="dot"></span>
                    </>
                  ) : (
                    formatText(msg.text)
                  )}
                  {msg.isStreaming && msg.text !== '' && (
                    <span className="cursor-blink">|</span>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && !loading && (
              <div className="quick-replies">
                <p className="quick-replies-title">Gợi ý cho bạn:</p>
                <div className="quick-replies-list">
                  <button onClick={() => { setInput('Điện thoại chơi game tốt nhất tầm giá 10 triệu'); handleSendQuick('Điện thoại chơi game tốt nhất tầm giá 10 triệu'); }}>
                     Điện thoại chơi game tầm 10tr
                  </button>
                  <button onClick={() => { setInput('Cửa hàng có hỗ trợ trả góp 0% không?'); handleSendQuick('Cửa hàng có hỗ trợ trả góp 0% không?'); }}>
                     Thủ tục trả góp 0%
                  </button>
                  <button onClick={() => { setInput('Top điện thoại chụp ảnh đẹp đang bán chạy'); handleSendQuick('Top điện thoại chụp ảnh đẹp đang bán chạy'); }}>
                     Top máy chụp ảnh đẹp
                  </button>
                  <button onClick={() => { setInput('Samsung dưới 15 triệu pin khỏe'); handleSendQuick('Samsung dưới 15 triệu pin khỏe'); }}>
                     Samsung dưới 15tr pin khỏe
                  </button>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chatbox-input">
            <input
              type="text"
              placeholder="Nhập câu hỏi của bạn..."
              value={input || ''}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              disabled={loading}
            />
            <button onClick={handleSend} disabled={!input.trim() || loading}>
              <FiSend />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbox;
