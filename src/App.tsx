/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { 
  Ruler, 
  History, 
  Settings, 
  MessageSquare, 
  Send, 
  User, 
  Bot, 
  Trash2, 
  ChevronRight,
  RefreshCw,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { Measurement, ChatMessage } from './types';

export default function App() {
  // Sensor State
  const [sensorHeightFromFloor, setSensorHeightFromFloor] = useState<number>(200); // Default 200cm
  const [currentSensorDistance, setCurrentSensorDistance] = useState<number | null>(null);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [history, setHistory] = useState<Measurement[]>([]);

  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize Gemini
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle Measurement
  const takeMeasurement = () => {
    setIsMeasuring(true);
    // Simulate sensor reading (distance from sensor to head)
    // Random value between 10cm and 150cm
    setTimeout(() => {
      const simulatedDistance = Math.floor(Math.random() * 140) + 10;
      setCurrentSensorDistance(simulatedDistance);
      
      const height = sensorHeightFromFloor - simulatedDistance;
      if (height > 0) {
        const newMeasurement: Measurement = {
          id: Date.now().toString(),
          height: parseFloat(height.toFixed(1)),
          timestamp: new Date(),
        };
        setHistory(prev => [newMeasurement, ...prev].slice(0, 10));
      }
      setIsMeasuring(false);
    }, 1500);
  };

  const clearHistory = () => {
    setHistory([]);
    setCurrentSensorDistance(null);
  };

  // Handle Chat
  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const userMessage: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: [...messages, userMessage].map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        })),
        config: {
          systemInstruction: "Anda adalah asisten kesehatan ahli. Anda membantu pengguna memahami data tinggi badan mereka, memberikan saran pertumbuhan, nutrisi, dan kesehatan umum. Jawablah dalam Bahasa Indonesia yang ramah dan informatif.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
        },
      });

      const botMessage: ChatMessage = {
        role: 'model',
        text: response.text || "Maaf, saya tidak bisa memproses permintaan Anda saat ini."
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Terjadi kesalahan saat menghubungi asisten AI." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const calculatedHeight = currentSensorDistance !== null 
    ? (sensorHeightFromFloor - currentSensorDistance).toFixed(1) 
    : "0.0";

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-slate-900 font-sans p-4 md:p-8">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Main Display & Controls */}
        <div className="lg:col-span-2 space-y-8">
          {/* Header */}
          <header className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">TinggiKu</h1>
              <p className="text-slate-500 text-sm">Antarmuka Pengukur Tinggi Badan Ultrasonik</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              Sensor Aktif
            </div>
          </header>

          {/* Main Measurement Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 relative overflow-hidden"
          >
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-slate-400 mb-4">
                <Ruler size={18} />
                <span className="text-xs font-semibold uppercase tracking-wider">Tinggi Badan Saat Ini</span>
              </div>
              
              <div className="flex items-baseline gap-4">
                <span className="text-8xl font-light tracking-tighter text-slate-900">
                  {isMeasuring ? "---" : calculatedHeight}
                </span>
                <span className="text-3xl font-medium text-slate-400">cm</span>
              </div>

              <div className="mt-8 flex flex-wrap gap-4">
                <button 
                  onClick={takeMeasurement}
                  disabled={isMeasuring}
                  className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-semibold flex items-center gap-2 hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isMeasuring ? (
                    <>
                      <RefreshCw className="animate-spin" size={20} />
                      Mengukur...
                    </>
                  ) : (
                    <>
                      <Ruler size={20} />
                      Mulai Ukur
                    </>
                  )}
                </button>
                
                <div className="flex items-center gap-4 px-6 py-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Jarak Sensor</div>
                  <div className="text-xl font-mono font-bold text-slate-700">
                    {currentSensorDistance !== null ? `${currentSensorDistance} cm` : "--"}
                  </div>
                </div>
              </div>
            </div>

            {/* Decorative background element */}
            <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-slate-50 rounded-full blur-3xl opacity-50" />
          </motion.div>

          {/* Settings & Calibration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 text-slate-400 mb-4">
                <Settings size={18} />
                <span className="text-xs font-semibold uppercase tracking-wider">Kalibrasi Sensor</span>
              </div>
              <p className="text-sm text-slate-500 mb-4">Atur ketinggian sensor dari lantai (cm).</p>
              <div className="flex items-center gap-4">
                <input 
                  type="range" 
                  min="100" 
                  max="250" 
                  value={sensorHeightFromFloor}
                  onChange={(e) => setSensorHeightFromFloor(parseInt(e.target.value))}
                  className="flex-1 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
                <span className="text-xl font-bold text-slate-900 w-16 text-right">{sensorHeightFromFloor}</span>
              </div>
            </div>

            <div className="bg-slate-900 rounded-3xl p-6 shadow-sm text-white">
              <div className="flex items-center gap-2 text-slate-400 mb-4">
                <Info size={18} />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Cara Kerja</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Sensor ultrasonik dipasang di langit-langit atau bingkai pintu. 
                Tinggi badan dihitung dengan rumus: 
                <br />
                <span className="font-mono text-emerald-400 font-bold">Tinggi = (H Lantai - Jarak Sensor)</span>
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: History & AI Assistant */}
        <div className="space-y-8">
          {/* History Card */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 h-[400px] flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 text-slate-400">
                <History size={18} />
                <span className="text-xs font-semibold uppercase tracking-wider">Riwayat Pengukuran</span>
              </div>
              {history.length > 0 && (
                <button 
                  onClick={clearHistory}
                  className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
              {history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center p-4">
                  <Ruler size={40} className="mb-2 opacity-20" />
                  <p className="text-sm">Belum ada data pengukuran.</p>
                </div>
              ) : (
                history.map((item) => (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-slate-200 transition-all"
                  >
                    <div>
                      <div className="text-lg font-bold text-slate-900">{item.height} cm</div>
                      <div className="text-[10px] text-slate-400 uppercase tracking-tighter">
                        {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {item.timestamp.toLocaleDateString()}
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-500 transition-colors" />
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {/* AI Assistant Button/Card */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 text-slate-400 mb-4">
              <MessageSquare size={18} />
              <span className="text-xs font-semibold uppercase tracking-wider">Asisten Kesehatan AI</span>
            </div>
            <p className="text-sm text-slate-500 mb-6">Tanyakan tentang pertumbuhan, nutrisi, atau tips kesehatan.</p>
            <button 
              onClick={() => setShowChat(true)}
              className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-semibold hover:bg-emerald-600 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <MessageSquare size={20} />
              Buka Konsultasi
            </button>
          </div>
        </div>
      </div>

      {/* Chat Modal */}
      <AnimatePresence>
        {showChat && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-2xl h-[80vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden border border-slate-200"
            >
              {/* Chat Header */}
              <div className="p-6 border-bottom border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                    <Bot size={24} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">Asisten TinggiKu</h2>
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                      <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Online</span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setShowChat(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <Trash2 size={20} />
                </button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-300">
                      <MessageSquare size={32} />
                    </div>
                    <div className="max-w-xs">
                      <p className="text-slate-900 font-semibold">Halo! Saya asisten AI Anda.</p>
                      <p className="text-sm text-slate-400">Tanyakan apa pun tentang tinggi badan atau kesehatan umum.</p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {["Tips tambah tinggi?", "Nutrisi tulang?", "Tinggi ideal?"].map(tip => (
                        <button 
                          key={tip}
                          onClick={() => setInput(tip)}
                          className="px-4 py-2 bg-slate-50 text-slate-600 text-xs rounded-full border border-slate-100 hover:bg-slate-100 transition-colors"
                        >
                          {tip}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                
                {messages.map((msg, idx) => (
                  <div 
                    key={idx} 
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        msg.role === 'user' ? 'bg-slate-900 text-white' : 'bg-emerald-100 text-emerald-600'
                      }`}>
                        {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                      </div>
                      <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                        msg.role === 'user' 
                          ? 'bg-slate-900 text-white rounded-tr-none' 
                          : 'bg-slate-50 text-slate-700 rounded-tl-none border border-slate-100'
                      }`}>
                        <div className="markdown-body">
                          <ReactMarkdown>{msg.text}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="flex gap-3">
                      <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                        <Bot size={16} />
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl rounded-tl-none border border-slate-100 flex gap-1">
                        <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                        <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-6 bg-slate-50 border-t border-slate-100">
                <div className="relative flex items-center">
                  <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ketik pertanyaan Anda..."
                    className="w-full pl-6 pr-14 py-4 bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!input.trim() || isTyping}
                    className="absolute right-2 p-3 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-all disabled:opacity-50 disabled:hover:bg-emerald-500"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
        .markdown-body p {
          margin-bottom: 0.5rem;
        }
        .markdown-body p:last-child {
          margin-bottom: 0;
        }
        .markdown-body ul {
          list-style-type: disc;
          padding-left: 1.25rem;
          margin-bottom: 0.5rem;
        }
      `}</style>
    </div>
  );
}
