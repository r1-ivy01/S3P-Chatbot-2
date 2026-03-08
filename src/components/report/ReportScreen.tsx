import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { TrendingUp, Brain, Target, Flame, BookOpen, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { getTopicMastery, getStudySessions, getStreak } from '@/lib/storage';
import { TopicMastery, StudySession } from '@/types/s3p';
import { motion } from 'framer-motion';

const COLORS = {
  strong: 'hsl(150, 60%, 40%)',
  improving: 'hsl(210, 80%, 55%)',
  weak: 'hsl(40, 95%, 55%)',
  'needs-revision': 'hsl(0, 72%, 51%)',
};

export function ReportScreen() {
  const [mastery, setMastery] = useState<TopicMastery[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    setMastery(getTopicMastery());
    setSessions(getStudySessions());
    setStreak(getStreak());
  }, []);

  const totalCorrect = sessions.reduce((s, d) => s + d.correctAnswers, 0);
  const totalWrong = sessions.reduce((s, d) => s + d.wrongAnswers, 0);
  const totalConcepts = sessions.reduce((s, d) => s + d.conceptsStudied, 0);
  const accuracy = totalCorrect + totalWrong > 0 ? Math.round((totalCorrect / (totalCorrect + totalWrong)) * 100) : 0;

  const strengthCounts = {
    strong: mastery.filter(m => m.strength === 'strong').length,
    improving: mastery.filter(m => m.strength === 'improving').length,
    weak: mastery.filter(m => m.strength === 'weak').length,
    'needs-revision': mastery.filter(m => m.strength === 'needs-revision').length,
  };

  const pieData = Object.entries(strengthCounts)
    .filter(([, v]) => v > 0)
    .map(([key, value]) => ({ name: key, value }));

  const last7Days = sessions.slice(-7);

  const hasData = mastery.length > 0 || sessions.length > 0;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-display font-bold text-gradient">Your Progress</h1>
        <p className="text-sm text-muted-foreground mt-1">Track your learning journey 📊</p>
      </div>

      {!hasData ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card rounded-xl p-8 text-center">
          <Brain className="h-12 w-12 text-primary mx-auto mb-4 opacity-50" />
          <h3 className="font-display font-semibold mb-2">No data yet!</h3>
          <p className="text-sm text-muted-foreground">Start chatting, practicing, and solving challenges to see your progress here.</p>
        </motion.div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: Flame, label: 'Streak', value: `${streak} days`, color: 'text-s3p-warm' },
              { icon: BookOpen, label: 'Concepts', value: totalConcepts.toString(), color: 'text-primary' },
              { icon: Target, label: 'Accuracy', value: `${accuracy}%`, color: 'text-s3p-success' },
              { icon: Brain, label: 'Topics', value: mastery.length.toString(), color: 'text-s3p-info' },
            ].map(({ icon: Icon, label, value, color }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="glass-card rounded-xl p-4 text-center"
              >
                <Icon className={`h-5 w-5 mx-auto mb-1.5 ${color}`} />
                <p className="text-xl font-display font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </motion.div>
            ))}
          </div>

          {/* Weekly Activity */}
          {last7Days.length > 0 && (
            <div className="glass-card rounded-xl p-5">
              <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" /> Weekly Activity
              </h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={last7Days}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 88%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => new Date(v).toLocaleDateString('en', { weekday: 'short' })} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="correctAnswers" fill="hsl(150, 60%, 40%)" name="Correct" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="wrongAnswers" fill="hsl(0, 72%, 51%)" name="Wrong" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Strength Distribution */}
          {pieData.length > 0 && (
            <div className="glass-card rounded-xl p-5">
              <h3 className="font-display font-semibold mb-4">Topic Strength</h3>
              <div className="flex items-center gap-6">
                <ResponsiveContainer width={150} height={150}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={60} innerRadius={35}>
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={COLORS[entry.name as keyof typeof COLORS]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {Object.entries(strengthCounts).filter(([,v]) => v > 0).map(([key, value]) => (
                    <div key={key} className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[key as keyof typeof COLORS] }} />
                      <span className="capitalize">{key.replace('-', ' ')}</span>
                      <span className="text-muted-foreground">({value})</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Topic Mastery Cards */}
          {mastery.length > 0 && (
            <div className="glass-card rounded-xl p-5">
              <h3 className="font-display font-semibold mb-4">Topic Mastery</h3>
              <div className="space-y-3">
                {mastery.map(t => (
                  <div key={t.topic} className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <p className="text-sm font-medium">{t.topic}</p>
                      <p className="text-xs text-muted-foreground capitalize">{t.subject} · Class {t.studentClass}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">{t.confidenceScore}%</p>
                        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${t.confidenceScore}%`,
                              backgroundColor: COLORS[t.strength],
                            }}
                          />
                        </div>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        t.strength === 'strong' ? 'bg-s3p-success/20 text-s3p-success' :
                        t.strength === 'improving' ? 'bg-s3p-info/20 text-s3p-info' :
                        t.strength === 'weak' ? 'bg-s3p-warning/20 text-s3p-warning' :
                        'bg-destructive/20 text-destructive'
                      }`}>
                        {t.strength}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
