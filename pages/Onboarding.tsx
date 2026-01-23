
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { 
  SAFETY_MANUAL, 
  TAX_DECLARATION_TEXT, 
  HEALTH_SAFETY_DECLARATION_TEXT 
} from '../constants';
import { generateQuiz } from '../services/geminiService';
import { QuizQuestion, User, Address, BankDetails } from '../types';
import { db } from '../services/db';

export const Onboarding: React.FC = () => {
  const [step, setStep] = useState(1);
  const [agreedTax, setAgreedTax] = useState(false);
  const [agreedSafety, setAgreedSafety] = useState(false);
  
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(db.getCurrentUser());

  useEffect(() => {
    if (!user || !user.id) {
      navigate('/login');
    }
  }, [user, navigate]);

  // Profile Data
  const [dob, setDob] = useState(user?.dob || '');
  const [address, setAddress] = useState<Address>(user?.address || { street: '', city: '', postcode: '' });
  const [bank, setBank] = useState<BankDetails>(user?.bankDetails || { accountName: '', accountNumber: '', sortCode: '' });

  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);

  if (!user) return null;

  const saveProfile = () => {
    const updatedUser = { ...user, dob, address, bankDetails: bank };
    db.saveUser(updatedUser);
    setUser(updatedUser);
    setStep(3);
  };

  const startQuiz = async () => {
    setLoading(true);
    const questions = await generateQuiz(SAFETY_MANUAL);
    setQuiz(questions);
    setAnswers(new Array(questions.length).fill(-1));
    setStep(4);
    setLoading(false);
  };

  const handleFinishTest = () => {
    const finalScore = answers.filter((ans, i) => ans === quiz[i].correctAnswerIndex).length;
    setScore(finalScore);
    setShowResults(true);

    const isPassed = finalScore >= (quiz.length * 0.5);
    const updatedUser: User = { 
      ...user, 
      dob, address, bankDetails: bank,
      testPassed: isPassed,
      failedAttempts: isPassed ? (user.failedAttempts || 0) : (user.failedAttempts || 0) + 1,
      testHistory: [
        ...(user.testHistory || []),
        { date: new Date().toISOString(), score: finalScore, passed: isPassed }
      ]
    };

    db.saveUser(updatedUser);
    setUser(updatedUser);
  };

  const finalizeOnboarding = () => {
    const finalUser = { ...user, onboarded: true };
    db.saveUser(finalUser);
    navigate('/');
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-6">
      <div className="mb-8">
        <div className="flex gap-2 mb-4">
          {[1, 2, 3, 4].map((s) => (
            <div 
              key={s} 
              className={`h-2 flex-1 rounded-full transition-colors ${step >= s ? 'bg-yellow-500' : 'bg-zinc-800'}`}
            />
          ))}
        </div>
        <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase">Crew Registration</h1>
        <p className="text-zinc-500 font-bold text-xs uppercase tracking-widest">Step {step} of 4 • {user.name}</p>
      </div>

      {step === 1 && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 text-white uppercase italic tracking-tight">Legal Declarations</h2>
            <div className="bg-zinc-950 p-4 rounded-lg text-[10px] text-zinc-400 mb-4 h-48 overflow-y-auto border border-zinc-800 whitespace-pre-wrap leading-relaxed font-medium">
              {TAX_DECLARATION_TEXT}
            </div>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input type="checkbox" checked={agreedTax} onChange={() => setAgreedTax(!agreedTax)} className="w-5 h-5 accent-yellow-500 rounded bg-zinc-800 border-zinc-700" />
              <span className="text-xs font-bold text-zinc-400 group-hover:text-white transition-colors uppercase tracking-widest">I accept the tax and insurance declaration</span>
            </label>
          </section>

          <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 text-white uppercase italic tracking-tight">On-Site Conduct</h2>
            <div className="bg-zinc-950 p-4 rounded-lg text-[10px] text-zinc-400 mb-4 h-48 overflow-y-auto border border-zinc-800 whitespace-pre-wrap leading-relaxed font-medium">
              {HEALTH_SAFETY_DECLARATION_TEXT}
            </div>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input type="checkbox" checked={agreedSafety} onChange={() => setAgreedSafety(!agreedSafety)} className="w-5 h-5 accent-yellow-500 rounded bg-zinc-800 border-zinc-700" />
              <span className="text-xs font-bold text-zinc-400 group-hover:text-white transition-colors uppercase tracking-widest">I agree to abide by professional conduct rules</span>
            </label>
          </section>
          <Button fullWidth disabled={!agreedTax || !agreedSafety} onClick={() => setStep(2)} className="italic font-black uppercase">Next: Dossier Details</Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6 animate-in slide-in-from-right duration-500">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-white mb-2 uppercase italic tracking-tight">Profile Dossier</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase mb-1 block tracking-widest">Date of Birth</label>
                <input type="date" value={dob} onChange={e => setDob(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:ring-1 focus:ring-yellow-500 outline-none font-bold" />
              </div>
              <div className="md:col-span-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase mb-1 block tracking-widest">Residential Address</label>
                <input type="text" placeholder="Street Address" value={address.street} onChange={e => setAddress({...address, street: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white mb-2 font-medium" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="City" value={address.city} onChange={e => setAddress({...address, city: e.target.value})} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white font-medium" />
                  <input type="text" placeholder="Postcode" value={address.postcode} onChange={e => setAddress({...address, postcode: e.target.value})} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white font-bold" />
                </div>
              </div>
              <div className="md:col-span-2 pt-4 border-t border-zinc-800">
                <label className="text-[10px] font-black text-zinc-500 uppercase mb-1 block tracking-widest">Payroll (Bank Details)</label>
                <input type="text" placeholder="Account Holder Name" value={bank.accountName} onChange={e => setBank({...bank, accountName: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white mb-2 font-bold uppercase" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="Sort Code (00-00-00)" value={bank.sortCode} onChange={e => setBank({...bank, sortCode: e.target.value})} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white font-mono" />
                  <input type="text" placeholder="Account Number" value={bank.accountNumber} onChange={e => setBank({...bank, accountNumber: e.target.value})} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white font-mono" />
                </div>
              </div>
            </div>
          </div>
          <Button fullWidth onClick={saveProfile} disabled={!dob || !address.street || !bank.accountNumber} className="italic font-black uppercase">Next: Safety Certification</Button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 text-white uppercase italic tracking-tight">Safety & Technique Manual</h2>
            <div className="bg-zinc-950 p-6 rounded-lg text-xs font-mono text-zinc-300 leading-relaxed border border-zinc-800 whitespace-pre-wrap h-96 overflow-y-auto custom-scrollbar">
              {SAFETY_MANUAL}
            </div>
          </div>
          <Button fullWidth onClick={startQuiz} loading={loading} className="italic font-black uppercase">{loading ? 'Synthesizing Test...' : 'Commence Competency Test'}</Button>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-8 animate-in fade-in duration-500">
          {!showResults ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-8">
              <h2 className="text-xl font-bold text-white text-center uppercase italic tracking-tight">Safety Certification Exam</h2>
              {quiz.map((q, qIdx) => (
                <div key={qIdx} className="space-y-4">
                  <p className="text-zinc-200 text-sm font-bold italic tracking-tight">{qIdx + 1}. {q.question}</p>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt, oIdx) => (
                      <button key={oIdx} onClick={() => {
                        const n = [...answers]; n[qIdx] = oIdx; setAnswers(n);
                      }} className={`text-left px-4 py-3 rounded-lg border text-xs font-bold transition-all ${answers[qIdx] === oIdx ? 'bg-yellow-500 border-yellow-500 text-black font-black italic' : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'}`}>
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <Button fullWidth disabled={answers.includes(-1)} onClick={handleFinishTest} className="italic font-black uppercase">Submit Final Answers</Button>
            </div>
          ) : (
            <div className="space-y-6 animate-in zoom-in duration-300">
              <div className={`p-8 rounded-2xl text-center border shadow-2xl ${score >= (quiz.length * 0.5) ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                <h2 className={`text-4xl font-black mb-2 italic tracking-tighter ${score >= (quiz.length * 0.5) ? 'text-green-500' : 'text-red-500'}`}>
                  {score >= (quiz.length * 0.5) ? 'CERTIFIED' : 'TEST FAILED'}
                </h2>
                <p className="text-white font-black uppercase tracking-widest text-xs">Final Result: {score} / {quiz.length}</p>
                <p className="text-zinc-500 text-[10px] mt-4 font-bold uppercase tracking-widest max-w-xs mx-auto">
                  {score >= (quiz.length * 0.5) ? 'Verification complete. You are authorized to accept production shifts.' : 'The safety standard was not met. Your profile is flagged for mandatory retraining.'}
                </p>
              </div>
              <div className="space-y-4">
                {quiz.map((q, i) => (
                  <div key={i} className={`p-4 rounded-lg border ${answers[i] === q.correctAnswerIndex ? 'bg-zinc-900 border-zinc-800' : 'bg-red-900/10 border-red-900/30'}`}>
                    <p className="text-white text-xs font-bold mb-2 uppercase italic">{i+1}. {q.question}</p>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase">Correct: <span className="text-green-500">{q.options[q.correctAnswerIndex]}</span></p>
                    {answers[i] !== q.correctAnswerIndex && <p className="text-[10px] text-red-400 italic uppercase font-bold mt-1">Your Selection: {q.options[answers[i]]}</p>}
                    <p className="text-[9px] text-zinc-600 mt-2 border-t border-zinc-800 pt-2 font-medium italic">Logic: {q.explanation}</p>
                  </div>
                ))}
              </div>
              <Button fullWidth onClick={finalizeOnboarding} className="italic font-black uppercase">Finalize & Go to Dashboard</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
