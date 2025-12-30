
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  BrainCircuit, 
  ChevronRight, 
  MessageCircle, 
  LineChart, 
  RotateCcw, 
  CheckCircle2,
  Timer,
  Info,
  ChevronDown,
  LayoutDashboard,
  Target,
  Zap,
  Coffee,
  Upload,
  Image as ImageIcon,
  Loader2,
  X
} from 'lucide-react';
import { MathProblem, SolverStep, AIAnalysis, ChatMessage } from './types';
import { GeminiMathService } from './services/geminiService';
import MathRenderer from './components/MathRenderer';

const PROBLEMS: MathProblem[] = [
  {
    id: '1',
    title: '一元二次方程根的判别',
    statement: '已知方程 x^2 - 5x + 6 = 0，请通过因式分解或求根公式找出所有的实数根。',
    difficulty: 'Easy',
    category: 'Algebra'
  },
  {
    id: '2',
    title: '定积分的几何意义',
    statement: '计算函数 f(x) = 2x + 3 在区间 [1, 3] 上的定积分。',
    difficulty: 'Medium',
    category: 'Calculus'
  }
];

const App: React.FC = () => {
  const [currentProblem, setCurrentProblem] = useState<MathProblem>(PROBLEMS[0]);
  const [steps, setSteps] = useState<SolverStep[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [lastInputTime, setLastInputTime] = useState(Date.now());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [fullReport, setFullReport] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      const idleTime = Date.now() - lastInputTime;
      if (idleTime > 12000 && currentInput.length > 2 && !isAiThinking) {
        handleAiCheck(true);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [lastInputTime, currentInput, isAiThinking]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Data = (reader.result as string).split(',')[1];
      setPreviewImage(reader.result as string);
      
      try {
        const extractedProblem = await GeminiMathService.extractProblemFromImage(base64Data, file.type);
        setCurrentProblem(extractedProblem);
        resetSession(); // 新题目开始，清空旧进度
      } catch (err) {
        alert("识别题目失败，请上传更清晰的图片。");
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAiCheck = async (isHesitationCheck = false) => {
    if (!currentInput.trim()) return;
    setIsAiThinking(true);
    try {
      const analysis = await GeminiMathService.analyzeProcess(currentProblem, steps, currentInput);
      setAiAnalysis(analysis);
      
      if (analysis.heuristicQuestion && (isHesitationCheck || steps.length > 0)) {
        const aiMessage: ChatMessage = {
          id: Date.now().toString(),
          role: 'assistant',
          content: analysis.heuristicQuestion,
          timestamp: Date.now()
        };
        setMessages(prev => {
          if (prev.length > 0 && prev[prev.length-1].content === analysis.heuristicQuestion) return prev;
          return [...prev, aiMessage];
        });
      }
    } catch (err) {
      console.error("AI 分析失败", err);
    } finally {
      setIsAiThinking(false);
    }
  };

  const addStep = useCallback(() => {
    if (!currentInput.trim()) return;
    const now = Date.now();
    const newStep: SolverStep = {
      id: now.toString(),
      content: currentInput,
      timestamp: now,
      duration: now - lastInputTime,
      status: 'pending'
    };
    setSteps(prev => [...prev, newStep]);
    setCurrentInput('');
    setLastInputTime(now);
    handleAiCheck(false);
  }, [currentInput, lastInputTime, currentProblem, steps]);

  const generateReport = async () => {
    setIsAiThinking(true);
    try {
      const report = await GeminiMathService.getFullReport(currentProblem, steps);
      setFullReport(report);
      setShowReport(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiThinking(false);
    }
  };

  const resetSession = () => {
    setSteps([]);
    setCurrentInput('');
    setAiAnalysis(null);
    setMessages([]);
    setShowReport(false);
    setLastInputTime(Date.now());
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row text-slate-800 bg-[#fbfcfd]">
      {/* 侧边栏：AI 监测与题目上传 */}
      <aside className="w-full md:w-80 bg-white border-r border-slate-200 flex flex-col shrink-0 shadow-sm z-20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-gradient-to-r from-indigo-50 to-white">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-100">
            <BrainCircuit size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight">MathFlow AI</h1>
            <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-widest">多模态启发式教练</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
          {/* 上传区域 */}
          <section>
            <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
              <ImageIcon size={12} /> 导入作业题目
            </h2>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`relative h-32 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-2 overflow-hidden
                ${isUploading ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50'}`}
            >
              {isUploading ? (
                <>
                  <Loader2 size={24} className="text-indigo-600 animate-spin" />
                  <span className="text-xs font-bold text-indigo-600">正在扫描题目...</span>
                </>
              ) : previewImage ? (
                <>
                  <img src={previewImage} alt="Preview" className="w-full h-full object-cover opacity-40 absolute inset-0" />
                  <Upload size={24} className="text-indigo-600 relative z-10" />
                  <span className="text-xs font-bold text-indigo-700 relative z-10">点击更换图片</span>
                </>
              ) : (
                <>
                  <Upload size={24} className="text-slate-400" />
                  <span className="text-xs font-bold text-slate-500">拍照或上传题目图片</span>
                </>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*" 
                className="hidden" 
              />
            </div>
          </section>

          {/* 当前题目显示 */}
          <section>
            <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
              <Target size={12} /> 识别结果
            </h2>
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 shadow-sm">
              <div className="flex justify-between items-start mb-3">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                  {currentProblem.category} • {currentProblem.difficulty === 'Easy' ? '基础' : '进阶'}
                </span>
              </div>
              <p className="text-sm font-bold mb-3 text-slate-900">{currentProblem.title}</p>
              <div className="text-sm text-slate-600 leading-relaxed bg-white/50 p-4 rounded-xl border border-dashed border-slate-200">
                <MathRenderer content={currentProblem.statement} />
              </div>
            </div>
          </section>

          {/* AI 实时追踪 */}
          <section>
            <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
              <Zap size={12} /> 思维状态
            </h2>
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border-2 transition-all duration-500 ${aiAnalysis?.detectedHesitation ? 'bg-amber-50 border-amber-200 shadow-md shadow-amber-100' : 'bg-slate-50 border-slate-100'}`}>
                <div className="flex items-center gap-2 mb-2 text-xs font-bold">
                  <Timer size={14} className={aiAnalysis?.detectedHesitation ? 'text-amber-600 animate-pulse' : 'text-slate-400'} />
                  监控：{aiAnalysis?.detectedHesitation ? "发现思考停顿" : "逻辑流动中"}
                </div>
              </div>

              {aiAnalysis?.errorAttribution && (
                <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-100 shadow-sm animate-in fade-in zoom-in-95">
                  <div className="flex items-center gap-2 mb-2 text-rose-700 font-bold text-xs">
                    <Info size={14} /> 归因：{aiAnalysis.errorAttribution.type}
                  </div>
                  <p className="text-xs text-rose-900 leading-relaxed">{aiAnalysis.errorAttribution.description}</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <button onClick={resetSession} className="w-full flex items-center justify-center gap-2 py-3 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-all">
            <RotateCcw size={14} /> 清空当前进度
          </button>
        </div>
      </aside>

      {/* 主工作区 */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-600 bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-ping" />
            AI 追踪中
          </div>
          <button 
            onClick={generateReport}
            disabled={steps.length === 0}
            className="flex items-center gap-2 bg-slate-900 hover:bg-indigo-600 disabled:opacity-20 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-lg transition-all"
          >
            <LineChart size={16} /> 生成错题归因报告
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-10 custom-scrollbar bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-opacity-5">
          <div className="max-w-3xl mx-auto space-y-8">
            {steps.map((step, idx) => (
              <div key={step.id} className="flex gap-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-2xl bg-white border-2 border-slate-100 shadow-sm flex items-center justify-center text-xs font-black text-slate-300">
                    {idx + 1}
                  </div>
                  <div className="w-0.5 flex-1 bg-gradient-to-b from-slate-200 to-transparent my-2" />
                </div>
                <div className="flex-1 bg-white rounded-3xl p-8 shadow-md border border-slate-100 relative">
                  <MathRenderer content={step.content} />
                  <div className="mt-4 text-[10px] text-slate-400 font-bold">思考耗时: {(step.duration / 1000).toFixed(1)}s</div>
                </div>
              </div>
            ))}

            <div className="flex gap-6 pb-20">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 shadow-lg flex items-center justify-center text-xs font-black text-white ring-4 ring-indigo-100">
                {steps.length + 1}
              </div>
              <div className="flex-1">
                <div className="bg-white rounded-[2rem] shadow-2xl border-2 border-indigo-100 p-2 focus-within:ring-8 focus-within:ring-indigo-50 transition-all">
                  <textarea
                    ref={inputRef}
                    value={currentInput}
                    onChange={(e) => { setCurrentInput(e.target.value); setLastInputTime(Date.now()); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addStep(); } }}
                    placeholder="输入解题步骤..."
                    className="w-full bg-transparent p-6 outline-none text-slate-700 min-h-[160px] resize-none text-xl leading-relaxed"
                  />
                  <div className="flex items-center justify-end p-4">
                    <button 
                      onClick={addStep}
                      disabled={!currentInput.trim()}
                      className="bg-indigo-600 text-white px-6 py-2.5 rounded-2xl font-bold flex items-center gap-2 shadow-lg disabled:opacity-20 transition-all"
                    >
                      提交步骤 <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 对话引导 */}
        <div className="p-6 border-t border-slate-100 bg-white/95 backdrop-blur-md">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg">
                <MessageCircle size={20} />
              </div>
              <h3 className="font-bold text-sm">启发式引导</h3>
              {isAiThinking && <Loader2 size={16} className="animate-spin text-indigo-400" />}
            </div>
            <div className="max-h-32 overflow-y-auto custom-scrollbar space-y-4">
              {messages.length === 0 ? (
                <div className="py-6 flex flex-col items-center justify-center text-slate-300">
                  <Coffee size={32} strokeWidth={1} className="mb-2" />
                  <p className="text-xs font-medium italic">如果你卡住了，我会在这里给你一点思路提示...</p>
                </div>
              ) : (
                messages.map(msg => (
                  <div key={msg.id} className="flex animate-in fade-in slide-in-from-top-2">
                    <div className="max-w-[85%] p-4 rounded-3xl text-sm font-medium bg-indigo-50 text-indigo-900 border border-indigo-100 rounded-tl-none">
                      {msg.content}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      {/* 报告弹窗 */}
      {showReport && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95">
            <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-indigo-600 text-white">
              <div className="flex items-center gap-4">
                <LayoutDashboard size={28} />
                <h2 className="text-2xl font-black">专属思维成长报告</h2>
              </div>
              <button onClick={() => setShowReport(false)} className="bg-black/10 p-3 rounded-full hover:bg-white/20 transition-all">
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-10 custom-scrollbar whitespace-pre-wrap text-slate-700 leading-relaxed text-lg">
              {fullReport}
            </div>
            <div className="p-8 bg-slate-50 flex justify-end gap-4">
              <button onClick={resetSession} className="px-8 py-3.5 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all border border-slate-200">开始新挑战</button>
              <button onClick={() => setShowReport(false)} className="px-8 py-3.5 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl">回到练习场</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
