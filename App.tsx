import React, { useState, useEffect } from 'react';
import InputSection from './components/InputSection';
import TaskList from './components/TaskList';
import PlanDisplay from './components/PlanDisplay';
import { TaskItem, DailyPlan, TaskType } from './types';
import { generateSmartSchedule } from './services/geminiService';
import { LayoutDashboard, Database, ChevronLeft, ChevronRight, RefreshCw, Wand2 } from 'lucide-react';

// Firebase Imports
import { db } from './firebaseConfig';
import { collection, getDocs, setDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';

const App: React.FC = () => {
  const [allTasks, setAllTasks] = useState<TaskItem[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Store plans by date string (YYYY-MM-DD)
  const [savedPlans, setSavedPlans] = useState<Record<string, DailyPlan>>({});
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true); // Loading state for initial fetch
  const [view, setView] = useState<'input' | 'dashboard'>('input');

  // --- FIREBASE FETCH DATA ---
  useEffect(() => {
    const fetchData = async () => {
      setIsLoadingData(true);
      try {
        // 1. Fetch Tasks
        const tasksSnapshot = await getDocs(collection(db, "tasks"));
        const tasksList = tasksSnapshot.docs.map(doc => doc.data() as TaskItem);
        setAllTasks(tasksList);

        // 2. Fetch Plans
        // Note: Ideally you might only fetch the current month's plans, but for simplicity we fetch all.
        const plansSnapshot = await getDocs(collection(db, "dailyPlans"));
        const plansMap: Record<string, DailyPlan> = {};
        plansSnapshot.forEach(doc => {
            plansMap[doc.id] = doc.data() as DailyPlan;
        });
        setSavedPlans(plansMap);

      } catch (error) {
        console.error("Error connecting to Firebase:", error);
        alert("Failed to load data from Firebase. Please check your configuration.");
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchData();
  }, []);

  // --- TASK MANAGEMENT (Cloud Sync) ---

  const handleAddTasks = async (newTasks: TaskItem[]) => {
    // Optimistic UI Update
    setAllTasks(prev => [...prev, ...newTasks]);
    
    // Sync to Firestore
    try {
        const promises = newTasks.map(task => 
            setDoc(doc(db, "tasks", task.id), task)
        );
        await Promise.all(promises);
    } catch (e) {
        console.error("Error adding tasks to DB:", e);
    }
  };

  const handleRemoveTask = async (id: string) => {
    // Optimistic UI Update
    setAllTasks(prev => prev.filter(t => t.id !== id));
    
    // Sync to Firestore
    try {
        await deleteDoc(doc(db, "tasks", id));
    } catch (e) {
        console.error("Error deleting task from DB:", e);
    }
  };

  const handleUpdateTask = async (updated: TaskItem) => {
    // Optimistic UI Update
    setAllTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
    
    // Sync to Firestore
    try {
        await updateDoc(doc(db, "tasks", updated.id), { ...updated });
    } catch (e) {
        console.error("Error updating task in DB:", e);
    }
  };

  // --- DATE HELPERS ---

  const changeDate = (days: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + days);
    setCurrentDate(newDate);
  };

  // Calculate Monday of the current selected week
  const getMonday = (d: Date) => {
    const dCopy = new Date(d);
    const day = dCopy.getDay();
    const diff = dCopy.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    return new Date(dCopy.setDate(diff));
  };
  const currentMonday = getMonday(currentDate);


  // --- PLAN GENERATION & UPDATES (Cloud Sync) ---

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    setView('dashboard');
    
    try {
      const dayOfWeek = currentDate.getDay(); 
      const dateStr = currentDate.toISOString().split('T')[0];
      
      const relevantTasks = allTasks.filter(task => {
        if (task.isCompleted) return false;
        // 1. Weekly Class
        if (task.type === TaskType.CLASS) return task.recurrenceDays?.includes(dayOfWeek);
        // 2. Deadlines specific to this date
        if (task.deadline === dateStr) return true;
        // 3. Projects & Homework (Always consider if not done)
        if ((task.type === TaskType.PROJECT || task.type === TaskType.HOMEWORK) && !task.isCompleted) return true;
        // 4. Routines (Always consider)
        if (task.type === TaskType.ROUTINE) return true;
        return false;
      });

      const fullDateStr = currentDate.toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      
      const generatedPlan = await generateSmartSchedule(relevantTasks, dateStr, fullDateStr);
      
      // Update Local State
      setSavedPlans(prev => ({
        ...prev,
        [dateStr]: generatedPlan
      }));

      // Sync to Firestore
      await setDoc(doc(db, "dailyPlans", dateStr), generatedPlan);
      
    } catch (error) {
      console.error(error);
      alert("生成计划失败，请重试");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateCurrentPlan = async (updatedPlan: DailyPlan) => {
      // Update Local State
      setSavedPlans(prev => ({
          ...prev,
          [updatedPlan.date]: updatedPlan
      }));

      // Sync to Firestore
      try {
        await setDoc(doc(db, "dailyPlans", updatedPlan.date), updatedPlan);
      } catch (e) {
          console.error("Error updating plan in DB:", e);
      }
  };

  const handleExport = () => {
      alert("计划已导出! (这里可以集成生成 PDF/Word 的功能)");
  };

  // Get plan for current date
  const currentDateStr = currentDate.toISOString().split('T')[0];
  const currentPlan = savedPlans[currentDateStr] || null;

  if (isLoadingData) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
              <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                  <p className="text-gray-500 font-medium">正在连接云端数据库...</p>
              </div>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-gray-900 flex flex-col md:flex-row">
      
      {/* Sidebar Navigation (Desktop) */}
      <aside className="hidden md:flex flex-col w-72 bg-white border-r border-gray-100 h-screen sticky top-0 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10">
        <div className="p-8 pb-4">
           <h1 className="text-2xl font-black tracking-tighter flex items-center gap-3 text-indigo-600">
             <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-200">
                <Wand2 className="w-5 h-5" />
             </div>
             智享计划
           </h1>
           <p className="text-xs text-gray-400 mt-2 font-medium tracking-wide pl-1">智能日程管理助手</p>
        </div>
        
        <nav className="flex-1 px-4 space-y-3 mt-4">
           <button 
             onClick={() => setView('input')}
             className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-bold text-left group relative overflow-hidden
                ${view === 'input' ? 'bg-gray-900 text-white shadow-xl shadow-gray-200' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
           >
             <Database className={`w-5 h-5 transition-colors ${view === 'input' ? 'text-indigo-300' : 'text-gray-400 group-hover:text-gray-600'}`} />
             <span>输入中心</span>
           </button>
           <button 
             onClick={() => setView('dashboard')}
             className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-bold text-left group relative overflow-hidden
                ${view === 'dashboard' ? 'bg-gray-900 text-white shadow-xl shadow-gray-200' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
           >
             <LayoutDashboard className={`w-5 h-5 transition-colors ${view === 'dashboard' ? 'text-indigo-300' : 'text-gray-400 group-hover:text-gray-600'}`} />
             <span>计划看板</span>
           </button>
        </nav>

        <div className="p-6">
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-xs font-bold text-gray-400 uppercase">Cloud Sync</span>
                </div>
                <p className="text-xs text-gray-500">数据已连接至 Firebase</p>
            </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        
        {/* Mobile Header / Nav */}
        <header className="md:hidden bg-white/80 backdrop-blur-md border-b border-gray-200 p-4 flex items-center justify-between sticky top-0 z-50">
           <span className="font-bold text-lg text-indigo-600 flex items-center gap-2"><Wand2 className="w-4 h-4"/> 智享计划</span>
           <div className="flex bg-gray-100 rounded-lg p-1">
              <button onClick={() => setView('input')} className={`p-2 rounded ${view === 'input' ? 'bg-white shadow' : ''}`}><Database className="w-4 h-4"/></button>
              <button onClick={() => setView('dashboard')} className={`p-2 rounded ${view === 'dashboard' ? 'bg-white shadow' : ''}`}><LayoutDashboard className="w-4 h-4"/></button>
           </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-10 scroll-smooth">
           
           {/* VIEW: INPUT CENTER */}
           {view === 'input' && (
               <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
                   <div className="mb-10">
                       <h2 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">输入中心</h2>
                       <p className="text-gray-500 text-lg">在此管理您的“全局任务库”。一次输入，智能安排。</p>
                   </div>
                   
                   <InputSection onAddTasks={handleAddTasks} />
                   <TaskList tasks={allTasks} onRemoveTask={handleRemoveTask} onUpdateTask={handleUpdateTask} />
               </div>
           )}

           {/* VIEW: DASHBOARD */}
           {view === 'dashboard' && (
               <div className="max-w-6xl mx-auto h-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
                   
                   {/* Date & Generate Controls */}
                   <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-6 mb-8">
                       <div>
                           <h2 className="text-3xl font-black text-gray-900 mb-1 tracking-tight">每日看板</h2>
                           <p className="text-gray-500 text-lg">美好的一天，从这里开始。</p>
                       </div>

                       <div className="flex items-center gap-4 bg-white p-2.5 rounded-2xl shadow-sm border border-gray-200 w-full lg:w-auto justify-between lg:justify-start">
                           <div className="flex items-center">
                               <button onClick={() => changeDate(-1)} className="p-3 hover:bg-gray-100 rounded-xl transition-colors"><ChevronLeft className="w-5 h-5 text-gray-600"/></button>
                               <div className="px-4 text-center min-w-[120px]">
                                   <span className="block font-bold text-gray-900 text-lg">{currentDate.toLocaleDateString('zh-CN', { weekday: 'short' })}</span>
                                   <span className="text-sm text-gray-500 font-medium">{currentDate.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}</span>
                               </div>
                               <button onClick={() => changeDate(1)} className="p-3 hover:bg-gray-100 rounded-xl transition-colors"><ChevronRight className="w-5 h-5 text-gray-600"/></button>
                           </div>
                           
                           <div className="w-px h-8 bg-gray-200 mx-2 hidden lg:block"></div>
                           
                           <button 
                              onClick={handleGeneratePlan}
                              className={`px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-100 flex items-center gap-2
                                ${currentPlan ? 'bg-white text-gray-900 border border-gray-200 hover:bg-gray-50 hover:border-gray-300' : 'bg-gray-900 text-white hover:bg-gray-800 hover:shadow-gray-300'}`}
                           >
                              {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin"/> : <RefreshCw className="w-4 h-4"/>}
                              {isGenerating ? '规划中...' : (currentPlan ? '重新生成' : '生成今日计划')}
                           </button>
                       </div>
                   </div>
                   
                   {/* Weekly Strip (Mon-Sun) */}
                   <div className="flex justify-between mb-8 overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0">
                       {Array.from({length: 7}).map((_, i) => {
                           const dayDate = new Date(currentMonday);
                           dayDate.setDate(currentMonday.getDate() + i);
                           
                           const isSelected = dayDate.toDateString() === currentDate.toDateString();
                           const isToday = dayDate.toDateString() === new Date().toDateString();
                           
                           return (
                               <button 
                                key={i} 
                                onClick={() => setCurrentDate(dayDate)}
                                className={`flex-1 min-w-[4rem] text-center p-4 rounded-[1.2rem] mx-1.5 transition-all duration-300
                                   ${isSelected 
                                    ? 'bg-gray-900 text-white transform -translate-y-1 shadow-xl shadow-gray-200' 
                                    : 'bg-white text-gray-400 hover:bg-gray-50 border border-transparent hover:border-gray-200 hover:shadow-sm'}
                                   ${isToday && !isSelected ? 'ring-2 ring-indigo-100 text-indigo-500' : ''}
                                `}
                               >
                                   <div className="text-xs font-bold mb-1 uppercase tracking-wider opacity-60">{dayDate.toLocaleDateString('zh-CN', {weekday: 'short'})}</div>
                                   <div className="font-black text-xl">{dayDate.getDate()}</div>
                               </button>
                           )
                       })}
                   </div>

                   <div className="flex-1">
                       {currentPlan ? (
                           <PlanDisplay 
                                plan={currentPlan} 
                                isLoading={isGenerating} 
                                onExport={handleExport} 
                                onUpdatePlan={handleUpdateCurrentPlan}
                           />
                       ) : (
                           <div className="h-96 flex flex-col items-center justify-center bg-white rounded-[2rem] border border-gray-100 shadow-sm text-gray-400">
                               <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                                  <LayoutDashboard className="w-8 h-8 opacity-20 text-gray-900" />
                               </div>
                               <p className="text-lg font-bold text-gray-900">今日暂无计划</p>
                               <p className="text-gray-400 max-w-xs text-center mt-2">点击“生成今日计划”，让 AI 帮您安排完美的一天。</p>
                           </div>
                       )}
                   </div>
               </div>
           )}
        </main>
      </div>
    </div>
  );
};

export default App;