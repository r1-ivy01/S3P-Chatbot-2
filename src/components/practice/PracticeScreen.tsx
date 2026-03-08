import { useState } from 'react';
import { Play, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { VoiceButton } from '@/components/VoiceButton';
import { Difficulty, QuestionType } from '@/types/s3p';
import { getChatSettings, recordStudyActivity, updateTopicMastery } from '@/lib/storage';
import { supabase } from '@/integrations/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

interface GeneratedQuestion {
  question: string;
  options?: string[];
  type: QuestionType;
  difficulty: Difficulty;
}

export function PracticeScreen() {
  const [topic, setTopic] = useState('');
  const [questionType, setQuestionType] = useState<QuestionType>('mcq');
  const [difficulty, setDifficulty] = useState<Difficulty>('mid');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [question, setQuestion] = useState<GeneratedQuestion | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [descriptiveAnswer, setDescriptiveAnswer] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const settings = getChatSettings();

  const handleGenerate = async () => {
    if (!topic.trim()) { toast.error('Please enter a topic'); return; }
    setIsGenerating(true);
    setQuestion(null);
    setFeedback(null);
    setSelectedOption(null);
    setDescriptiveAnswer('');
    setIsCorrect(null);

    try {
      const response = await supabase.functions.invoke('chat', {
        body: {
          messages: [{ role: 'user', content: `Generate a ${difficulty} ${questionType} question on: ${topic}` }],
          settings,
          type: 'generate-practice',
          practiceConfig: { topic, questionType, difficulty },
        },
      });
      if (response.error) throw new Error(response.error.message);
      const data = response.data;
      setQuestion({
        question: data.question || data.answer || data.content,
        options: data.options,
        type: questionType,
        difficulty,
      });
    } catch {
      toast.error('Could not generate question. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmitAnswer = async () => {
    const answer = questionType === 'mcq' ? selectedOption : descriptiveAnswer.trim();
    if (!answer) { toast.error('Please provide an answer'); return; }
    setIsEvaluating(true);

    try {
      const response = await supabase.functions.invoke('chat', {
        body: {
          messages: [{ role: 'user', content: `Question: ${question?.question}\nStudent answer: ${answer}` }],
          settings,
          type: 'evaluate-answer',
          practiceConfig: { topic, questionType, difficulty },
        },
      });
      if (response.error) throw new Error(response.error.message);
      const data = response.data;
      const correct = data.correct ?? false;
      setIsCorrect(correct);
      setFeedback(data.answer || data.content || data.feedback);
      recordStudyActivity(correct ? 'practice-correct' : 'practice-wrong');
      updateTopicMastery(topic, {
        subject: settings.subject,
        studentClass: settings.studentClass,
        practiceCorrect: correct ? 1 : 0,
        practiceWrong: correct ? 0 : 1,
      });
    } catch {
      toast.error('Could not evaluate answer.');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-display font-bold text-gradient">Practice Zone</h1>
        <p className="text-sm text-muted-foreground mt-1">Pick a topic, choose your level, and test yourself!</p>
      </div>

      {/* Config */}
      <div className="glass-card rounded-xl p-4 space-y-3">
        <Input
          placeholder="Topic (e.g., Quadratic Equations, Chemical Reactions)"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="h-10"
        />
        <div className="flex gap-2">
          <Select value={questionType} onValueChange={(v) => setQuestionType(v as QuestionType)}>
            <SelectTrigger className="flex-1 h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mcq">MCQ</SelectItem>
              <SelectItem value="descriptive">Descriptive</SelectItem>
            </SelectContent>
          </Select>
          <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
            <SelectTrigger className="flex-1 h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="mid">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleGenerate} disabled={isGenerating} className="h-9">
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Play className="h-4 w-4 mr-1" /> Generate</>}
          </Button>
        </div>
      </div>

      {/* Question */}
      <AnimatePresence>
        {question && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                difficulty === 'easy' ? 'bg-s3p-success/20 text-s3p-success' :
                difficulty === 'mid' ? 'bg-s3p-warning/20 text-s3p-warning' :
                'bg-destructive/20 text-destructive'
              }`}>
                {difficulty.toUpperCase()}
              </span>
              <span className="text-xs text-muted-foreground uppercase">{questionType}</span>
            </div>

            <MarkdownRenderer content={question.question} />

            {questionType === 'mcq' && question.options && (
              <div className="space-y-2">
                {question.options.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedOption(opt)}
                    className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm transition-all ${
                      selectedOption === opt
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border hover:border-primary/50 text-foreground'
                    }`}
                  >
                    <span className="font-medium mr-2">{String.fromCharCode(65 + i)}.</span>
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {questionType === 'descriptive' && (
              <Textarea
                placeholder="Write your answer here..."
                value={descriptiveAnswer}
                onChange={(e) => setDescriptiveAnswer(e.target.value)}
                rows={4}
              />
            )}

            <Button
              onClick={handleSubmitAnswer}
              disabled={isEvaluating || (!selectedOption && !descriptiveAnswer.trim())}
              className="w-full"
            >
              {isEvaluating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Submit Answer
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-xl p-5 border ${
              isCorrect ? 'border-s3p-success/50 bg-s3p-success/5' : 'border-destructive/50 bg-destructive/5'
            }`}
          >
            <div className="flex items-center gap-2 mb-3">
              {isCorrect ? (
                <><CheckCircle className="h-5 w-5 text-s3p-success" /><span className="font-display font-semibold text-s3p-success">Correct! 🎉</span></>
              ) : (
                <><XCircle className="h-5 w-5 text-destructive" /><span className="font-display font-semibold text-destructive">Not quite right</span></>
              )}
              <VoiceButton text={feedback} />
            </div>
            <MarkdownRenderer content={feedback} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
