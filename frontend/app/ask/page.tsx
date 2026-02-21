'use client';
import { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, Sparkles, RefreshCw } from 'lucide-react';
import { askLLM } from '@/lib/api';
import Header from '@/components/layout/Header';

const SUGGESTIONS = [
  'What is our current runway?',
  'Where are we spending the most money?',
  'What would happen if we cut infrastructure costs by 30%?',
  'Are there any unusual spending patterns?',
  'How is our revenue trending?',
  'What are the biggest risks to our runway?',
];

interface Message { role: 'user' | 'assistant'; content: string; }

export default function AskPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages(m => [...m, { role: 'user', content: text }]);
    setInput('');
    setLoading(true);
    try {
      const r = await askLLM(text);
      setMessages(m => [...m, { role: 'assistant', content: r.answer }]);
    } catch {
      setMessages(m => [...m, { role: 'assistant', content: 'Unable to get a response. Make sure the backend is running and an OpenAI API key is configured.' }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col h-screen">
      <Header title="Ask AI" subtitle="Ask questions about your financial data" />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {messages.length === 0 ? (
          <div className="max-w-xl mx-auto">
            <div className="text-center mb-8 mt-4">
              <div className="w-14 h-14 rounded-[18px] flex items-center justify-center mx-auto mb-4"
                style={{ background: 'linear-gradient(135deg, rgba(0,113,227,0.15), rgba(175,82,222,0.15))', border: '1px solid rgba(255,255,255,0.6)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: '0 4px 16px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.8)' }}>
                <Sparkles size={22} className="text-[#0071e3]" strokeWidth={1.5} />
              </div>
              <h2 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight mb-1">Financial AI Assistant</h2>
              <p className="text-[13px] text-[#6e6e73] font-medium">Ask anything about your runway, burn rate, or spending patterns</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => send(s)}
                  className="p-3.5 rounded-[14px] text-left text-[13px] font-medium text-[#1d1d1f] transition-all hover:-translate-y-0.5"
                  style={{ background: 'rgba(255,255,255,0.55)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.65)', boxShadow: '0 2px 8px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.8)', transition: 'all 0.15s ease' }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-[8px] flex items-center justify-center mr-2.5 flex-shrink-0 mt-0.5"
                    style={{ background: 'linear-gradient(135deg, #0071e3, #af52de)', boxShadow: '0 2px 8px rgba(0,113,227,0.25)', flexShrink: 0 }}>
                    <Sparkles size={12} className="text-white" strokeWidth={2} />
                  </div>
                )}
                <div
                  className="max-w-[80%] px-4 py-3 rounded-[16px] text-[13px] font-medium leading-relaxed"
                  style={m.role === 'user' ? {
                    background: 'linear-gradient(135deg, #0071e3, #42a5f5)',
                    color: 'white',
                    boxShadow: '0 2px 8px rgba(0,113,227,0.25), inset 0 1px 0 rgba(255,255,255,0.2)',
                  } : {
                    background: 'rgba(255,255,255,0.65)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    border: '1px solid rgba(255,255,255,0.7)',
                    color: '#1d1d1f',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)',
                  }}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="w-7 h-7 rounded-[8px] flex items-center justify-center mr-2.5 flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #0071e3, #af52de)', boxShadow: '0 2px 8px rgba(0,113,227,0.25)' }}>
                  <Sparkles size={12} className="text-white" strokeWidth={2} />
                </div>
                <div className="px-4 py-3 rounded-[16px]"
                  style={{ background: 'rgba(255,255,255,0.65)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.7)', boxShadow: '0 2px 8px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)' }}>
                  <RefreshCw size={13} className="text-[#aeaeb2] animate-spin" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input bar */}
      <div className="px-6 pb-6 pt-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex gap-2.5 rounded-[16px] p-2"
            style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.7)', boxShadow: '0 4px 16px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.9)' }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send(input))}
              placeholder="Ask about your finances…"
              className="flex-1 bg-transparent text-[13px] font-medium text-[#1d1d1f] placeholder:text-[#aeaeb2] outline-none px-2"
            />
            <button
              onClick={() => send(input)}
              disabled={!input.trim() || loading}
              className="w-8 h-8 rounded-[10px] flex items-center justify-center transition-all disabled:opacity-30"
              style={{ background: 'linear-gradient(135deg, #0071e3, #42a5f5)', boxShadow: '0 2px 6px rgba(0,113,227,0.35), inset 0 1px 0 rgba(255,255,255,0.2)' }}
            >
              <Send size={13} className="text-white" strokeWidth={2.5} />
            </button>
          </div>
          <p className="text-center text-[11px] text-[#aeaeb2] font-medium mt-2">
            AI uses summarized metrics only — no raw transaction data is sent
          </p>
        </div>
      </div>
    </div>
  );
}
