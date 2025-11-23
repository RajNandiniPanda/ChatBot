
import React, { useState, useRef, useEffect } from 'react';
import { AccountPlan, Message } from './types';
import { ChatMessage } from './components/ChatMessage';
import { AccountPlanDisplay } from './components/AccountPlanDisplay';
import { geminiService } from './services/geminiService';
import { SendIcon, SparklesIcon, IntelGenieIcon, MicIcon, TrashIcon, CheckCircleIcon } from './components/Icons';
import { Content } from '@google/genai';

// Toast Notification Component
const Toast = ({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) => (
  <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border animate-fade-in-up transition-all duration-500 ${
    type === 'success' ? 'bg-[#0A0A0A] border-green-500/20 text-green-400' : 'bg-[#0A0A0A] border-red-500/20 text-red-400'
  }`}>
    {type === 'success' ? <CheckCircleIcon className="w-5 h-5" /> : <span className="text-xl">⚠️</span>}
    <span className="text-sm font-medium text-zinc-200">{message}</span>
  </div>
);

const App: React.FC = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init-1',
      role: 'model',
      text: "Hi! I’m Intel Genie, your AI-powered Company Research & Account Plan Builder.\nTell me a company name, and I’ll research it, synthesize insights, and help you draft or update a strategic account plan."
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [accountPlan, setAccountPlan] = useState<AccountPlan | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  
  // Notification State
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [lastUpdatedSection, setLastUpdatedSection] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const toggleListening = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showNotification("Voice input is not supported in this browser.", 'error');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? prev + " " + transcript : transcript));
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  // Centralized function to handle API interaction based on message history
  const processAIResponse = async (currentHistory: Message[]) => {
    setIsTyping(true);

    try {
      // The last message is the user's new input
      const userMessage = currentHistory[currentHistory.length - 1];
      
      // Prepare history for API (exclude the last message which is sent separately as 'text')
      const historyContext: Content[] = currentHistory.slice(0, -1).map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      // Call Research API - Pass current Plan to allow updates via chat
      const result = await geminiService.sendResearchMessage(
        historyContext, 
        userMessage.text, 
        accountPlan || undefined
      );

      const botMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        text: result.text,
        groundingChunks: result.groundingChunks
      };
      
      setMessages(prev => [...prev, botMessage]);

      // Check if the AI updated the plan based on the chat
      if (result.updatedPlan) {
        setAccountPlan(result.updatedPlan);
        if (result.sectionUpdated) {
           setLastUpdatedSection(result.sectionUpdated);
           showNotification(`${result.sectionUpdated} updated based on your request!`);
           setTimeout(() => setLastUpdatedSection(null), 2500);
        }
      }

    } catch (error: any) {
      console.error(error);
      const errorMessage = error.message || "An error occurred.";
      showNotification(errorMessage, 'error');
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "I'm sorry, I encountered an error while processing your request. Please try again."
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const userText = input;
    setInput('');
    
    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: userText,
    };
    
    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    
    // Trigger AI
    await processAIResponse(newHistory);
  };

  const handleEditMessage = (id: string, newText: string) => {
    const messageIndex = messages.findIndex(m => m.id === id);
    if (messageIndex === -1) return;

    // 1. Truncate history up to the message being edited
    // 2. Update the message text
    // 3. Discard everything after it
    const truncatedHistory = messages.slice(0, messageIndex);
    
    const updatedMessage: Message = {
      ...messages[messageIndex],
      text: newText,
      id: Date.now().toString() // Give it a fresh ID to force re-render if needed
    };

    const newHistory = [...truncatedHistory, updatedMessage];
    setMessages(newHistory);

    // Trigger AI generation based on the updated context
    processAIResponse(newHistory);
  };

  const handleGeneratePlan = async () => {
    if (messages.length < 2) return;
    setIsGeneratingPlan(true);

    try {
      const history: Content[] = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      
      const plan = await geminiService.generateAccountPlan(history);
      setAccountPlan(plan);
      showNotification("Account Plan generated successfully!");
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "I've drafted the Account Plan based on our research. You can now ask me to update specific sections (e.g., 'Add Microsoft to competitors') or use the edit icons."
      }]);

    } catch (error) {
        console.error(error);
        showNotification("Failed to generate plan.", 'error');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleUpdateSection = async (sectionName: string, instructions: string) => {
    if (!accountPlan) return;
    setIsGeneratingPlan(true);

    try {
      const updatedPlan = await geminiService.updatePlanSection(accountPlan, sectionName, instructions);
      setAccountPlan(updatedPlan);
      setLastUpdatedSection(sectionName);
      showNotification(`${sectionName} updated successfully!`);
      
      // Clear highlight after 2 seconds
      setTimeout(() => setLastUpdatedSection(null), 2000);

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: `I've updated the **${sectionName}** section as you requested.`
      }]);
    } catch (error) {
      console.error(error);
      showNotification("Failed to update section.", 'error');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleReset = () => {
    if (window.confirm("Are you sure you want to clear the current workspace? This cannot be undone.")) {
      setAccountPlan(null);
      setMessages([{
        id: Date.now().toString(),
        role: 'model',
        text: "Context cleared. Tell me which account you want to work on next."
      }]);
      showNotification("Workspace cleared.");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const canSend = input.trim().length > 0 && !isTyping;

  return (
    <div className="h-screen w-full bg-zinc-950 text-zinc-50 relative overflow-hidden">
      {notification && (
        <Toast 
          message={notification.message} 
          type={notification.type} 
          onClose={() => setNotification(null)} 
        />
      )}

      {/* background blobs */}
      <div className="pointer-events-none fixed inset-0 opacity-70">
        <div className="absolute -top-40 -left-40 h-80 w-80 bg-indigo-600/30 blur-3xl rounded-full" />
        <div className="absolute -bottom-40 -right-24 h-96 w-96 bg-purple-600/25 blur-3xl rounded-full" />
        <div className="absolute top-1/3 -right-10 h-56 w-56 bg-emerald-500/20 blur-3xl rounded-full" />
      </div>

      <div className="relative w-full h-full px-4 sm:px-6 lg:px-10 pt-6 pb-8 flex flex-col gap-4">
        {/* HEADER */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-400 to-emerald-400 flex items-center justify-center shadow-[0_0_40px_rgba(79,70,229,0.65)]">
                <IntelGenieIcon className="w-6 h-6 text-zinc-950" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 flex items-center justify-center text-[8px] font-bold text-emerald-950 ring-2 ring-zinc-950">
                AI
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight">Intel Genie</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {accountPlan && (
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-[11px] font-medium">
                <CheckCircleIcon className="w-3.5 h-3.5" />
                Plan synced
              </div>
            )}
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-900/80 px-3 py-1.5 text-[11px] text-zinc-300 hover:border-red-400/60 hover:text-red-300 hover:bg-zinc-900 transition-colors"
            >
              <TrashIcon className="w-3.5 h-3.5" />
              Reset space
            </button>
          </div>
        </header>

        {/* MAIN GRID – full height */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 items-stretch flex-1 h-full overflow-hidden">
          {/* LEFT: CHAT PANEL */}
          <section className="relative flex flex-col h-full bg-zinc-950/60 border border-zinc-800/80 rounded-3xl overflow-hidden shadow-[0_25px_80px_rgba(0,0,0,0.6)] backdrop-blur-xl">
            <div className="absolute inset-x-10 -top-24 h-40 bg-gradient-to-b from-indigo-500/35 via-fuchsia-500/10 to-transparent blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-zinc-800/70 bg-zinc-950/60">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-zinc-300">Conversation canvas</span>
                <span className="text-[11px] text-zinc-500">
                  Talk naturally. The plan will follow your intent.
                </span>
              </div>
              {!accountPlan && (
                <button
                  onClick={handleGeneratePlan}
                  disabled={isGeneratingPlan || messages.length < 2}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-[0_0_20px_rgba(79,70,229,0.7)] hover:from-indigo-400 hover:to-purple-400 disabled:opacity-60 disabled:shadow-none transition-all"
                >
                  <SparklesIcon className="w-3.5 h-3.5" />
                  {isGeneratingPlan ? 'Thinking...' : 'Draft plan'}
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-3 pt-2 space-y-2 custom-scrollbar">
              {messages.map(m => (
                <ChatMessage key={m.id} message={m} onEdit={handleEditMessage} />
              ))}
              {isTyping && (
                <div className="flex items-center gap-3 animate-fade-in-up px-4 py-2">
                  <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                    <IntelGenieIcon className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="flex space-x-1">
                    <div className="w-1.5 h-1.5 bg-zinc-600 rounded-full animate-bounce delay-0"></div>
                    <div className="w-1.5 h-1.5 bg-zinc-600 rounded-full animate-bounce delay-150"></div>
                    <div className="w-1.5 h-1.5 bg-zinc-600 rounded-full animate-bounce delay-300"></div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-zinc-800/80 bg-zinc-950/80 px-3 py-3">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>Shift+Enter for newline · Enter to send</span>
                  <span className="hidden sm:inline-flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${isGeneratingPlan ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
                    {isGeneratingPlan ? 'Aligning plan with chat' : 'Live context tracking enabled'}
                  </span>
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1 relative group">
                    <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-transparent to-purple-500/10 opacity-50 group-focus-within:opacity-100 transition-opacity" />
                    <textarea
                      spellCheck={false}
                      rows={2}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask about a company, deal risk, exec priorities, numbers to hit..."
                      className="relative w-full resize-none bg-zinc-950/85 border border-zinc-800/80 rounded-2xl px-3 py-2.5 text-xs sm:text-sm text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400/60 placeholder-zinc-600 transition-all"
                    />
                  </div>
                  <button
                    onClick={toggleListening}
                    className={`h-9 w-9 rounded-full border bg-zinc-900/80 flex items-center justify-center transition-all ${
                      isListening
                        ? 'border-emerald-400 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.7)]'
                        : 'border-zinc-700/80 hover:border-indigo-400/60 hover:text-indigo-300'
                    }`}
                  >
                    <MicIcon
                      className={`w-4 h-4 ${
                        isListening ? 'text-emerald-300' : 'text-zinc-400'
                      }`}
                    />
                  </button>
                  <button
                    onClick={handleSendMessage}
                    disabled={!canSend}
                    className={`h-9 w-9 rounded-full flex items-center justify-center transition-all ${
                      canSend
                        ? 'bg-indigo-500 hover:bg-indigo-400 shadow-[0_0_20px_rgba(79,70,229,0.7)]'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-60'
                    }`}
                  >
                    <SendIcon className="w-4 h-4 text-white" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT: PLAN PANEL */}
          <section className="relative h-full bg-zinc-950/70 border border-zinc-800/80 rounded-3xl shadow-[0_26px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl flex flex-col overflow-hidden">
            <div className="absolute inset-x-10 -top-24 h-40 bg-gradient-to-b from-emerald-500/35 via-sky-500/10 to-transparent blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-zinc-800/70 bg-zinc-950/70">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-zinc-300">Live account plan</span>
                <span className="text-[11px] text-zinc-500">
                  Every refinement keeps the narrative and numbers in sync.
                </span>
              </div>
              {accountPlan ? (
                <div className="hidden sm:flex items-center gap-2 text-[11px] text-zinc-400">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Plan linked to this chat
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2 text-[11px] text-zinc-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                  Draft a plan to unlock this space
                </div>
              )}
            </div>

            <div className="flex-1 px-3 py-3 overflow-y-auto custom-scrollbar">
              <AccountPlanDisplay
                plan={accountPlan}
                onUpdateSection={handleUpdateSection}
                isLoading={isGeneratingPlan}
                lastUpdatedSection={lastUpdatedSection}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
};

export default App;
