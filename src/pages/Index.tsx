import { useState } from 'react';
import { MessageCircle, Dumbbell, Zap, BarChart3 } from 'lucide-react';
import { ChatScreen } from '@/components/chat/ChatScreen';
import { PracticeScreen } from '@/components/practice/PracticeScreen';
import { ChallengeScreen } from '@/components/challenge/ChallengeScreen';
import { ReportScreen } from '@/components/report/ReportScreen';
import { motion } from 'framer-motion';

type Tab = 'chat' | 'practice' | 'challenge' | 'report';

const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'practice', label: 'Practice', icon: Dumbbell },
  { id: 'challenge', label: 'Challenge', icon: Zap },
  { id: 'report', label: 'Report', icon: BarChart3 },
];

const Index = () => {
  const [activeTab, setActiveTab] = useState<Tab>('chat');

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <span className="text-primary-foreground font-display font-bold text-sm">S3</span>
          </div>
          <h1 className="font-display font-bold text-lg">S3P</h1>
        </div>
        <span className="text-xs text-muted-foreground">NCERT Class 9–10</span>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-hidden">
        {activeTab === 'chat' && <ChatScreen />}
        {activeTab === 'practice' && (
          <div className="h-full overflow-y-auto"><PracticeScreen /></div>
        )}
        {activeTab === 'challenge' && (
          <div className="h-full overflow-y-auto"><ChallengeScreen /></div>
        )}
        {activeTab === 'report' && (
          <div className="h-full overflow-y-auto"><ReportScreen /></div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="flex items-center border-t border-border bg-card px-2 py-1.5 safe-area-bottom">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-lg transition-colors relative ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="tab-indicator"
                  className="absolute -top-1.5 w-8 h-0.5 rounded-full bg-primary"
                />
              )}
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Index;
