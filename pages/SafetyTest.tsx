
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { SAFETY_MANUAL } from '../constants';
import { generateQuiz } from '../services/geminiService';
import { QuizQuestion, User } from '../types';
import { db } from '../services/db';

export const SafetyTest: React.FC = () => {
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewMode, setReviewMode] = useState(false);
  const [showHints, setShowHints] = useState<Record<number, boolean>>({});
  const [score, setScore] = useState(0);
  const navigate = useNavigate();

  const user = db.getCurrentUser();

  const fetchQuiz = async () => {
    setLoading(true);
    setReviewMode(false);
    const questions = await generateQuiz(SAFETY_MANUAL);
    setQuiz(questions);
    setAnswers(new Array(questions.length).fill(-1));
    setLoading(false);
  };

  useEffect(() => {
    if (!user) {
       navigate('/login');
       return;
    }
    fetchQuiz();
  }, [user, navigate]);

  if (!user) return null;

  const handleSubmit = () => {
    const finalScore = answers.filter((ans, i) => ans === quiz[i].correctAnswerIndex).length;
    const isPassed = finalScore >= (quiz.length * 0.5);
    setScore(finalScore);
    setReviewMode(true);

    const history = user.testHistory || [];
    const updatedUser: User = {
      ...user,
      failedAttempts: isPassed ? user.failedAttempts : (user.failedAttempts || 0) + 1,
      testHistory: [
        ...history,
        { date: new Date().toISOString(), score: finalScore, passed: isPassed }
      ]
    };
    
    db.saveUser(updatedUser);
  };

  const handleFinish = () => {
    const passed = score >= (quiz.length * 0.5);
    if (passed) {
      const updatedUser = { 
        ...user, 
        testPassed: true, 
        lastTestDate: new Date().toISOString(),
        onboarded: true 
      };
      db.saveUser(updatedUser);
      navigate('/');
    } else {
      // Allow them to exit the loop, but they stay marked as failed
      navigate('/');
    }
  };

  const handleSkip = () => {
    if (window.confirm("Skipping the test will mark you as 'Certification Pending' and management will be notified. Proceed?")) {
      const updatedUser = { ...user, testPassed: false, onboarded: true };
      db.saveUser(updatedUser);
      navigate('/');
    }
  };

  const toggleHint = (idx: number) => {
    setShowHints(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-zinc-400">Loading safety test...</p>
        </div>
      </div>
    );
  }

  const passed = score >= (quiz.length * 0.5);

  return (
    <div className="max-w-3xl mx-auto py-12 px-6">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-white">Safety Competency</h1>
          <p className="text-zinc-500">Recertification Required</p>
        </div>
        {!reviewMode && (
          <button 
            onClick={handleSkip}
            className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors underline"
          >
            Skip Test (Demo/Emergency)
          </button>
        )}
      </div>

      {reviewMode ? (
        <div className="space-y-8 animate-in fade-in zoom-in duration-300">
          <div className={`p-8 rounded-2xl text-center border ${passed ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
            <h2 className={`text-4xl font-black mb-2 ${passed ? 'text-green-500' : 'text-red-500'}`}>
              {passed ? 'PASSED' : 'NOT PASSED'}
            </h2>
            <p className="text-xl text-white font-bold mb-4">Score: {score} / {quiz.length}</p>
            <p className="text-zinc-400 max-w-md mx-auto mb-6">
              {passed 
                ? "Certification successful. Your status has been updated."
                : "You didn't reach the 50% pass mark. This failure has been logged for management review."}
            </p>
            {!passed && (
               <Button variant="secondary" onClick={fetchQuiz}>
                 Try Again Now
               </Button>
            )}
          </div>

          <div className="space-y-6">
            <h3 className="text-xl font-bold text-white">Review Mistakes & Learn</h3>
            {quiz.map((q, i) => {
              const isCorrect = answers[i] === q.correctAnswerIndex;
              return (
                <div key={i} className={`p-6 rounded-xl border transition-all ${isCorrect ? 'bg-zinc-900 border-zinc-800' : 'bg-red-950/20 border-red-900/50 shadow-lg'}`}>
                  <div className="flex justify-between gap-4 mb-4">
                    <p className="text-white font-medium">{i + 1}. {q.question}</p>
                    <span className={isCorrect ? 'text-green-500 font-bold' : 'text-red-500 font-bold'}>
                      {isCorrect ? 'CORRECT' : 'INCORRECT'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-2 mb-4">
                    {q.options.map((opt, oIdx) => {
                      let colorClass = "text-zinc-500";
                      if (oIdx === q.correctAnswerIndex) colorClass = "text-green-500 font-bold";
                      if (oIdx === answers[i] && !isCorrect) colorClass = "text-red-500 font-bold line-through";
                      
                      return (
                        <div key={oIdx} className={`text-sm flex items-center gap-2 ${colorClass}`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${oIdx === q.correctAnswerIndex ? 'bg-green-500' : 'bg-transparent'}`}></div>
                          {opt}
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800">
                    <p className="text-[10px] font-bold text-zinc-500 uppercase mb-1">Feedback:</p>
                    <p className="text-sm text-zinc-300 italic">{q.explanation}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <Button fullWidth onClick={handleFinish} variant={passed ? 'primary' : 'secondary'}>
            {passed ? 'Finish & Start Working' : 'Exit to Dashboard'}
          </Button>
        </div>
      ) : (
        <div className="space-y-8 animate-in slide-in-from-bottom duration-500">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-xl">
            <div className="space-y-12">
              {quiz.map((q, qIndex) => (
                <div key={qIndex} className="space-y-4">
                  <div className="flex justify-between items-center">
                    <p className="text-white text-lg font-bold leading-tight">{qIndex + 1}. {q.question}</p>
                    <button 
                      onClick={() => toggleHint(qIndex)}
                      className="text-xs bg-zinc-800 px-2 py-1 rounded hover:bg-zinc-700 transition-colors text-zinc-400"
                    >
                      {showHints[qIndex] ? 'Hide Hint' : '💡 Need a hint?'}
                    </button>
                  </div>

                  {showHints[qIndex] && (
                    <div className="bg-yellow-500/10 border border-yellow-500/20 p-3 rounded-lg text-xs text-yellow-200 animate-in fade-in slide-in-from-left duration-200">
                      <strong>Hint:</strong> {q.hint}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3">
                    {q.options.map((opt, oIndex) => (
                      <button
                        key={oIndex}
                        onClick={() => {
                          const newAns = [...answers];
                          newAns[qIndex] = oIndex;
                          setAnswers(newAns);
                        }}
                        className={`text-left px-5 py-4 rounded-xl border transition-all duration-200 ${
                          answers[qIndex] === oIndex 
                            ? 'bg-yellow-500 border-yellow-500 text-black font-black' 
                            : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <Button 
            fullWidth 
            disabled={answers.includes(-1)}
            onClick={handleSubmit}
            className="sticky bottom-6 shadow-2xl"
          >
            Submit Test
          </Button>
        </div>
      )}
    </div>
  );
};
