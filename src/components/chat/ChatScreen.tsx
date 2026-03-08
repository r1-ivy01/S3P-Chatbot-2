import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, BookOpen, AlertCircle, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { VoiceButton } from '@/components/VoiceButton';
import { ChatMessage, ChatSettings, ExplanationMode, StudentClass, Subject } from '@/types/s3p';
import { getChatSettings, saveChatSettings, recordStudyActivity, updateTopicMastery } from '@/lib/storage';
import { detectLanguageStyle } from '@/lib/helpers';
import { supabase } from '@/integrations/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

export function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState<ChatSettings>(getChatSettings());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const updateSettings = (update: Partial<ChatSettings>) => {
    const newSettings = { ...settings, ...update };
    setSettings(newSettings);
    saveChatSettings(newSettings);
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const detectedLang = detectLanguageStyle(trimmed);
    updateSettings({ languageStyle: detectedLang });

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const contextMessages = [...messages.slice(-8), userMsg].map(m => ({
        role: m.role,
        content: m.content,
      }));

      const response = await supabase.functions.invoke('chat', {
        body: {
          messages: contextMessages,
          settings: { ...settings, languageStyle: detectedLang },
          type: 'doubt',
        },
      });

      if (response.error) throw new Error(response.error.message);

      const data = response.data;
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.answer || data.content || 'Sorry, I could not generate a response.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMsg]);
      recordStudyActivity('concept');
      if (data.topic) {
        updateTopicMastery(data.topic, {
          subject: settings.subject,
          studentClass: settings.studentClass,
          doubtsAsked: 1,
        });
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      toast.error('Failed to get response. Please try again.');
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Sorry, something went wrong. Please try again! 🙏',
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGeneratePractice = async (concept: string) => {
    setIsLoading(true);
    try {
      const response = await supabase.functions.invoke('chat', {
        body: {
          messages: [{ role: 'user', content: concept }],
          settings,
          type: 'practice',
        },
      });
      if (response.error) throw new Error(response.error.message);
      const data = response.data;
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.answer || data.content || 'Here are some practice questions...',
        timestamp: new Date(),
      }]);
    } catch {
      toast.error('Could not generate practice questions.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMistakeAnalysis = async () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (!lastUserMsg) return;
    setIsLoading(true);
    try {
      const response = await supabase.functions.invoke('chat', {
        body: {
          messages: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
          settings,
          type: 'mistake-analysis',
        },
      });
      if (response.error) throw new Error(response.error.message);
      const data = response.data;
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.answer || data.content || 'Let me analyze...',
        timestamp: new Date(),
      }]);
    } catch {
      toast.error('Could not analyze mistakes.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Settings Bar */}
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border bg-card rounded-t-lg">
        <Select value={settings.studentClass} onValueChange={(v) => updateSettings({ studentClass: v as StudentClass })}>
          <SelectTrigger className="w-[100px] h-8 text-xs">
            <SelectValue placeholder="Class" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="9">Class 9</SelectItem>
            <SelectItem value="10">Class 10</SelectItem>
          </SelectContent>
        </Select>

        <Select value={settings.subject} onValueChange={(v) => updateSettings({ subject: v as Subject })}>
          <SelectTrigger className="w-[130px] h-8 text-xs">
            <SelectValue placeholder="Subject" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="science">Science</SelectItem>
            <SelectItem value="mathematics">Mathematics</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1 ml-auto">
          {(['easy', 'medium', 'exam-style'] as ExplanationMode[]).map(mode => (
            <Button
              key={mode}
              variant={settings.explanationMode === mode ? 'default' : 'outline'}
              size="sm"
              className="h-7 text-xs capitalize"
              onClick={() => updateSettings({ explanationMode: mode })}
            >
              {mode === 'exam-style' ? '📝 Exam' : mode === 'easy' ? '😊 Easy' : '📖 Medium'}
            </Button>
          ))}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-display font-semibold mb-2">Ask your doubt!</h2>
            <p className="text-muted-foreground text-sm max-w-sm">
              Type in Hinglish, Tanglish, or simple English. I'll answer the same way! 🎯
            </p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center max-w-md">
              {[
                "Photosynthesis kya hai?",
                "Pythagoras theorem explain karo",
                "Ohm's law samjhao easy mein",
                "Chemical reactions types batao"
              ].map(q => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="text-xs px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground hover:bg-primary/10 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <AnimatePresence>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] px-4 py-3 ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-assistant'}`}>
                {msg.role === 'assistant' ? (
                  <>
                    <MarkdownRenderer content={msg.content} />
                    <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border/50">
                      <VoiceButton text={msg.content} />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-muted-foreground hover:text-primary text-xs"
                        onClick={() => handleGeneratePractice(msg.content.slice(0, 200))}
                      >
                        <BookOpen className="h-3.5 w-3.5 mr-1" />
                        Practice
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-muted-foreground hover:text-primary text-xs"
                        onClick={handleMistakeAnalysis}
                      >
                        <AlertCircle className="h-3.5 w-3.5 mr-1" />
                        Mistakes
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm">{msg.content}</p>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div className="flex justify-start">
            <div className="chat-bubble-assistant px-5 py-4">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
                <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
                <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-border bg-card rounded-b-lg">
        <form
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Apna doubt type karo... 💭"
            className="flex-1 h-10 text-sm"
            disabled={isLoading}
          />
          <Button type="submit" size="sm" className="h-10 px-4" disabled={isLoading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
