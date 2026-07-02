import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { aiService } from '../services/savingsService';
import toast from 'react-hot-toast';
import { Bot, Send, Sparkles, User, HelpCircle } from 'lucide-react';

interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export const AIAdvisor: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestionChips = [
    'How can I save more?',
    'Where am I overspending?',
    'Analyze my expenses.',
    'Suggest a monthly budget.',
    'How much should I invest?'
  ];

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Load past insights as chat history
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const history = await aiService.getInsights();
        const chatMsgs: ChatMessage[] = [];
        // Map history entries chronologically
        history.reverse().forEach((item: any) => {
          chatMsgs.push({
            sender: 'user',
            text: item.prompt,
            timestamp: new Date(item.createdAt),
          });
          chatMsgs.push({
            sender: 'ai',
            text: item.response,
            timestamp: new Date(item.createdAt),
          });
        });

        if (chatMsgs.length === 0) {
          chatMsgs.push({
            sender: 'ai',
            text: `Hello ${user?.name || 'there'}! I am FinPilot, your AI financial advisor. 🤖\n\nI can analyze your spending history, track your monthly budgets, and offer custom advice to help you reach your goals. Feel free to select any prompt below or ask your own question!`,
            timestamp: new Date(),
          });
        }
        setMessages(chatMsgs);
      } catch (error) {
        console.error('Failed to load insights history', error);
      }
    };
    loadHistory();
  }, [user]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    // Add user message
    const userMsg: ChatMessage = {
      sender: 'user',
      text: textToSend,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setLoading(true);

    try {
      const data = await aiService.chat(textToSend);
      // Add AI reply
      const aiReply: ChatMessage = {
        sender: 'ai',
        text: data.response,
        timestamp: new Date(data.createdAt),
      };
      setMessages((prev) => [...prev, aiReply]);
    } catch (error) {
      console.error(error);
      toast.error('AI Advisor is currently offline. Please try again.');
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: "I'm having trouble connecting right now. Please check your network and try again soon.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(inputValue);
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-140px)]">
      {/* Header Info */}
      <div className="glass p-4 flex items-center justify-between border-b border-glass-border rounded-t-2xl shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-accent-violet to-accent-cyan flex items-center justify-center text-white shadow-md shadow-accent-violet/10">
            <Bot className="w-5.5 h-5.5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white">FinPilot AI Assistant</h2>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-accent-cyan animate-pulse"></span>
              <span className="text-[10px] text-text-secondary">Ready to analyze</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-accent-cyan bg-accent-cyan/10 border border-accent-cyan/15 px-3 py-1.5 rounded-xl font-semibold">
          <Sparkles className="w-3.5 h-3.5" /> Personalized Advice
        </div>
      </div>

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-white/[0.01] border-x border-glass-border space-y-6">
        {messages.map((msg, index) => {
          const isAi = msg.sender === 'ai';
          return (
            <div key={index} className={`flex gap-3 max-w-[85%] ${isAi ? 'self-start' : 'self-end ml-auto flex-row-reverse'}`}>
              {/* Avatar indicator */}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                isAi ? 'bg-accent-violet/10 border-accent-violet/15 text-accent-violet' : 'bg-accent-cyan/10 border-accent-cyan/15 text-accent-cyan'
              }`}>
                {isAi ? <Bot className="w-4.5 h-4.5" /> : <User className="w-4.5 h-4.5" />}
              </div>

              {/* Bubble */}
              <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                isAi ? 'bg-white/[0.04] border border-glass-border text-text-primary rounded-tl-none' : 'bg-gradient-to-tr from-accent-violet to-accent-blue text-white rounded-tr-none shadow-md shadow-accent-violet/10'
              }`}>
                <p className="whitespace-pre-line">{msg.text}</p>
                <span className="text-[9px] opacity-60 mt-2 block text-right">
                  {msg.timestamp.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}

        {/* Loading bubble */}
        {loading && (
          <div className="flex gap-3 max-w-[80%] self-start">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border bg-accent-violet/10 border-accent-violet/15 text-accent-violet">
              <Bot className="w-4.5 h-4.5" />
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.04] border border-glass-border rounded-tl-none flex items-center gap-2 text-text-secondary text-sm">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-text-secondary/60 animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 rounded-full bg-text-secondary/60 animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 rounded-full bg-text-secondary/60 animate-bounce"></span>
              </div>
              Analyzing ledger data...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips & Inputs */}
      <div className="glass p-4 rounded-b-2xl border-t border-glass-border bg-[#0a0a1a]/60 shrink-0 space-y-4">
        {/* Suggestion chips */}
        {messages.length <= 2 && (
          <div className="flex flex-wrap gap-2">
            {suggestionChips.map((chip) => (
              <button
                key={chip}
                onClick={() => handleSendMessage(chip)}
                className="py-1.5 px-3 rounded-lg border border-glass-border hover:border-accent-cyan hover:bg-white/5 text-text-secondary hover:text-white text-xs font-semibold flex items-center gap-1 transition-all"
                disabled={loading}
              >
                <HelpCircle className="w-3.5 h-3.5 text-accent-cyan" /> {chip}
              </button>
            ))}
          </div>
        )}

        {/* Form Input */}
        <form onSubmit={handleFormSubmit} className="flex gap-2">
          <input
            type="text"
            className="glass-input pl-4 pr-10 py-3"
            placeholder="Type your question for FinPilot AI..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="glass-btn glass-btn-primary p-3 rounded-xl shadow-md shrink-0"
            disabled={loading || !inputValue.trim()}
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
export default AIAdvisor;
