import { useState, useEffect } from 'react';
import { Zap, CheckCircle, XCircle, Loader2, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { VoiceButton } from '@/components/VoiceButton';
import { DailyChallenge } from '@/types/s3p';
import { getChatSettings, getDailyChallenge, saveDailyChallenge, getStreak, updateStreak, recordStudyActivity, updateTopicMastery } from '@/lib/storage';
import { supabase } from '@/integrations/supabase/client';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

export function ChallengeScreen() {
  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [answer, setAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [streak, setStreak] = useState(getStreak());
  const settings = getChatSettings();

  useEffect(() => {
    const saved = getDailyChallenge();
    if (saved) setChallenge(saved);
  }, []);

  const generateChallenge = async () => {
    setIsLoading(true);
    try {
      const response = await supabase.functions.invoke('chat', {
        body: {
          messages: [{ role: 'user', content: 'Generate a daily challenge question' }],
          settings,
          type: 'daily-challenge',
        },
      });
      if (response.error) throw new Error(response.error.message);
      const data = response.data;
      const newChallenge: DailyChallenge = {
        id: crypto.randomUUID(),
        date: new Date().toISOString().split('T')[0],
        topic: data.topic || 'General',
        question: data.question || data.answer || data.content,
        type: data.options ? 'mcq' : 'descriptive',
        difficulty: 'mid',
        options: data.options,
        completed: false,
      };
      setChallenge(newChallenge);
      saveDailyChallenge(newChallenge);
    } catch {
      toast.error('Could not generate challenge.');
    } finally {
      setIsLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!challenge) return;
    const studentAnswer = challenge.type === 'mcq' ? selectedOption : answer.trim();
    if (!studentAnswer) { toast.error('Please provide an answer'); return; }
    setIsEvaluating(true);

    try {
      const response = await supabase.functions.invoke('chat', {
        body: {
          messages: [{ role: 'user', content: `Question: ${challenge.question}\nAnswer: ${studentAnswer}` }],
          settings,
          type: 'evaluate-answer',
        },
      });
      if (response.error) throw new Error(response.error.message);
      const data = response.data;
      const correct = data.correct ?? false;
      const updated = { ...challenge, completed: true, correct, explanation: data.answer || data.content };
      setChallenge(updated);
      saveDailyChallenge(updated);
      setFeedback(data.answer || data.content);
      if (correct) { updateStreak(); setStreak(s => s + 1); }
      recordStudyActivity(correct ? 'practice-correct' : 'practice-wrong');
      if (challenge.topic) {
        updateTopicMastery(challenge.topic, {
          subject: settings.subject,
          studentClass: settings.studentClass,
          challengesSolved: correct ? 1 : 0,
        });
      }
    } catch {
      toast.error('Could not evaluate answer.');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-display font-bold text-gradient">Daily Challenge</h1>
        <p className="text-sm text-muted-foreground mt-1">One question a day keeps the exams at bay! 🔥</p>
        <div className="flex items-center justify-center gap-2 mt-3">
          <Trophy className="h-5 w-5 text-s3p-warm" />
          <span className="text-sm font-semibold">{streak} day streak</span>
        </div>
      </div>

      {!challenge && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card rounded-xl p-8 text-center">
          <Zap className="h-12 w-12 text-s3p-warm mx-auto mb-4" />
          <h3 className="font-display font-semibold mb-2">Ready for today's challenge?</h3>
          <p className="text-sm text-muted-foreground mb-4">Get a question based on what you've been studying!</p>
          <Button onClick={generateChallenge} disabled={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Zap className="h-4 w-4 mr-2" />}
            Get Today's Challenge
          </Button>
        </motion.div>
      )}

      {challenge && !challenge.completed && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-0.5 rounded-full bg-s3p-warm/20 text-s3p-warm font-medium">
              {challenge.topic}
            </span>
            <span className="text-xs text-muted-foreground uppercase">{challenge.type}</span>
          </div>
          <MarkdownRenderer content={challenge.question} />

          {challenge.type === 'mcq' && challenge.options ? (
            <div className="space-y-2">
              {challenge.options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedOption(opt)}
                  className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm transition-all ${
                    selectedOption === opt ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                  }`}
                >
                  <span className="font-medium mr-2">{String.fromCharCode(65 + i)}.</span>{opt}
                </button>
              ))}
            </div>
          ) : (
            <Textarea placeholder="Type your answer..." value={answer} onChange={(e) => setAnswer(e.target.value)} rows={3} />
          )}

          <Button onClick={submitAnswer} disabled={isEvaluating} className="w-full">
            {isEvaluating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Submit
          </Button>
        </motion.div>
      )}

      {challenge?.completed && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className={`rounded-xl p-5 border ${
            challenge.correct ? 'border-s3p-success/50 bg-s3p-success/5' : 'border-destructive/50 bg-destructive/5'
          }`}>
            <div className="flex items-center gap-2 mb-3">
              {challenge.correct ? (
                <><CheckCircle className="h-5 w-5 text-s3p-success" /><span className="font-display font-semibold text-s3p-success">Correct! 🎉</span></>
              ) : (
                <><XCircle className="h-5 w-5 text-destructive" /><span className="font-display font-semibold text-destructive">Not quite!</span></>
              )}
            </div>
            {(feedback || challenge.explanation) && (
              <>
                <MarkdownRenderer content={feedback || challenge.explanation || ''} />
                <div className="mt-2"><VoiceButton text={feedback || challenge.explanation || ''} /></div>
              </>
            )}
          </div>
          <p className="text-center text-sm text-muted-foreground">Come back tomorrow for another challenge! 💪</p>
        </motion.div>
      )}
    </div>
  );
}
