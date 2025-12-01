
import React, { useState, useEffect } from 'react';
import { DailyPlan, ScheduleItem } from '../types';
import { Download, Sun, Sunset, Moon, CheckCircle2, Clock, Trash2, RotateCcw, PenLine } from 'lucide-react';

interface PlanDisplayProps {
  plan: DailyPlan | null;
  isLoading: boolean;
  onExport: () => void;
  onUpdatePlan: (plan: DailyPlan) => void;
}

const PlanDisplay: React.FC<PlanDisplayProps> = ({ plan, isLoading, onExport, onUpdatePlan }) => {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600 mb-6"></div>
        <h3 className="text-xl font-bold text-gray-800">正在为您规划...</h3>
        <p className="text-gray-500 mt-2 max-w-sm">正在安排时间，协调任务，优化您的日程。</p>
      </div>
    );
  }

  if (!plan) return null;

  // --- LOGIC HELPERS ---

  const handleUpdateItem = (id: string, updates: Partial<ScheduleItem>) => {
    const newSchedule = plan.schedule.map(item => 
      item.id === id ? { ...item, ...updates } : item
    );
    onUpdatePlan({ ...plan, schedule: newSchedule });
  };

  const handleDeleteItem = (id: string) => {
    if(!confirm("确定要删除这项计划吗？")) return;
    const newSchedule = plan.schedule.filter(item => item.id !== id);
    onUpdatePlan({ ...plan, schedule: newSchedule });
  };

  // Helper: "14:00" -> 840 (minutes)
  const parseTime = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  // Helper: 840 -> "14:00"
  const formatTime = (minutes: number) => {
    const h = Math.floor(minutes / 60) % 24;
    const m = minutes % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const handlePostpone = (id: string) => {
    const index = plan.schedule.findIndex(i => i.id === id);
    if (index === -1) return;

    const DELAY_MINS = 30;
    let newSchedule = [...plan.schedule];
    
    // Function to shift a task
    const shiftTask = (idx: number, delay: number) => {
        const item = newSchedule[idx];
        const [start, end] = item.timeRange.split('-');
        if (!start || !end) return; // safety

        const newStart = formatTime(parseTime(start) + delay);
        const newEnd = formatTime(parseTime(end) + delay);
        
        newSchedule[idx] = {
            ...item,
            timeRange: `${newStart}-${newEnd}`
        };
    };

    // 1. Shift target task
    shiftTask(index, DELAY_MINS);

    // 2. Ripple effect: Check overlaps downwards
    for (let i = index + 1; i < newSchedule.length; i++) {
        const prevItem = newSchedule[i - 1];
        const currItem = newSchedule[i];

        // Parse relevant times
        const prevEndMins = parseTime(prevItem.timeRange.split('-')[1]);
        const currStartMins = parseTime(currItem.timeRange.split('-')[0]);

        // If FIXED, we hit a wall. Stop shifting to allow user to resolve manually, 
        // or just don't shift the fixed item but continue checking logic?
        // User requirement: "Smartly arrange".
        // Simple logic: If overlap, push current. If current is FIXED, stop pushing.
        
        if (currItem.type === 'fixed') {
             break; // Cannot move class/meeting
        }

        if (currStartMins < prevEndMins) {
            // Overlap detected, shift this task too
            shiftTask(i, DELAY_MINS);
        } else {
            // No overlap, gap is sufficient, stop ripple
            break;
        }
    }

    onUpdatePlan({ ...plan, schedule: newSchedule });
  };


  // --- COMPONENT ---

  const grouped = {
    morning: plan.schedule.filter(i => i.category === 'morning'),
    afternoon: plan.schedule.filter(i => i.category === 'afternoon'),
    evening: plan.schedule.filter(i => i.category === 'evening'),
  };

  const ScheduleCard = ({ item }: { item: ScheduleItem }) => {
    const [isEditingDesc, setIsEditingDesc] = useState(false);

    return (
      <div className={`relative group transition-all duration-300 rounded-xl border mb-3
        ${item.isCompleted 
            ? 'bg-gray-50 border-gray-100 opacity-60' 
            : 'bg-white border-white shadow-sm hover:shadow-md hover:border-indigo-100'}
      `}>
        {/* Color Strip Indicator */}
        <div className={`absolute left-0 top-3 bottom-3 w-1 rounded-r-full 
            ${item.type === 'fixed' ? 'bg-blue-500' : 
              item.type === 'routine' ? 'bg-emerald-500' : 
              item.type === 'work' ? 'bg-violet-500' : 'bg-gray-300'}
        `}></div>

        <div className="pl-4 pr-3 py-3">
            {/* Header: Time & Actions */}
            <div className="flex justify-between items-start mb-1">
                <input 
                    className={`font-mono text-sm font-bold bg-transparent border-b border-transparent hover:border-gray-300 focus:border-indigo-500 focus:outline-none w-28
                        ${item.isCompleted ? 'text-gray-400' : 'text-indigo-900'}
                    `}
                    value={item.timeRange}
                    onChange={(e) => handleUpdateItem(item.id, { timeRange: e.target.value })}
                />
                
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                     <button 
                        onClick={() => handlePostpone(item.id)}
                        title="顺延 30分钟 (Postpone)"
                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                     >
                        <Clock className="w-4 h-4" />
                     </button>
                     <button 
                        onClick={() => handleDeleteItem(item.id)}
                        title="删除 (Delete)"
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                     >
                        <Trash2 className="w-4 h-4" />
                     </button>
                </div>
            </div>

            {/* Title */}
            <div className="mb-2 pr-8 relative">
                 <input 
                    className={`text-lg font-bold bg-transparent border-b border-transparent hover:border-gray-300 focus:border-indigo-500 focus:outline-none w-full
                        ${item.isCompleted ? 'text-gray-500 line-through' : 'text-gray-800'}
                    `}
                    value={item.title}
                    onChange={(e) => handleUpdateItem(item.id, { title: e.target.value })}
                 />
                 <button 
                    onClick={() => handleUpdateItem(item.id, { isCompleted: !item.isCompleted })}
                    className={`absolute right-0 top-1 p-1 rounded-full transition-colors 
                        ${item.isCompleted ? 'text-green-500 bg-green-50' : 'text-gray-300 hover:text-green-500 hover:bg-gray-50'}
                    `}
                 >
                     {item.isCompleted ? <CheckCircle2 className="w-6 h-6 fill-current" /> : <div className="w-6 h-6 rounded-full border-2 border-current"></div>}
                 </button>
            </div>

            {/* Editable Description */}
            <div className="relative">
                <textarea 
                    className={`w-full text-sm leading-relaxed bg-transparent resize-none focus:outline-none focus:bg-gray-50 rounded p-1 transition-all min-h-[3rem]
                        ${item.isCompleted ? 'text-gray-400' : 'text-gray-600'}
                        ${!item.description ? 'italic opacity-50' : ''}
                    `}
                    value={item.description}
                    placeholder="在此输入详情/备注..."
                    onChange={(e) => handleUpdateItem(item.id, { description: e.target.value })}
                />
                <PenLine className="w-3 h-3 text-gray-300 absolute right-1 bottom-2 pointer-events-none" />
            </div>

            {/* Tags */}
            <div className="flex gap-2 mt-2">
                {item.type === 'fixed' && <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-medium">固定课程</span>}
                {item.type === 'routine' && <span className="text-[10px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-medium">日常</span>}
                {item.type === 'work' && <span className="text-[10px] bg-violet-50 text-violet-600 px-2 py-0.5 rounded font-medium">任务/项目</span>}
            </div>
        </div>
      </div>
    );
  };

  const DayColumn = ({ title, icon: Icon, items, bgGradient }: any) => (
    <div className={`rounded-3xl p-1 h-full flex flex-col ${bgGradient}`}>
      <div className="p-4 flex items-center gap-2 text-white/90">
        <Icon className="w-5 h-5" />
        <h3 className="font-bold text-lg tracking-wide">{title}</h3>
      </div>
      <div className="bg-white/90 backdrop-blur-md flex-1 rounded-[1.3rem] p-3 overflow-y-auto space-y-2 shadow-inner">
        {items.length === 0 ? (
           <div className="h-full flex items-center justify-center text-gray-400 text-sm italic">无安排</div>
        ) : (
          items.map((item: ScheduleItem) => <ScheduleCard key={item.id} item={item} />)
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Header Card */}
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-8 rounded-[2rem] shadow-2xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between md:items-end gap-4">
            <div>
               <h2 className="text-4xl font-black mb-2 tracking-tight">{plan.displayDate}</h2>
               <p className="opacity-80 text-lg font-light max-w-xl leading-relaxed">{plan.summary}</p>
               
               {plan.focusOfTheDay && (
                  <div className="mt-6 inline-flex items-center gap-3 bg-white/10 px-5 py-2.5 rounded-full border border-white/10 backdrop-blur-sm">
                      <span className="text-yellow-400 text-xl">✨</span>
                      <span className="font-medium tracking-wide">今日专注: {plan.focusOfTheDay}</span>
                  </div>
               )}
            </div>
            
            <button 
                onClick={onExport}
                className="bg-white text-gray-900 px-6 py-3 rounded-xl font-bold hover:bg-gray-100 transition-all shadow-lg flex items-center gap-2"
            >
                <Download className="w-5 h-5" />
                <span>导出计划</span>
            </button>
        </div>
        
        {/* Abstract shapes */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/20 rounded-full blur-[80px] -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[60px] -ml-10 -mb-10"></div>
      </div>

      {/* Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 min-h-[600px]">
        <DayColumn 
            title="上午 (Morning)" 
            icon={Sun} 
            items={grouped.morning} 
            bgGradient="bg-gradient-to-b from-orange-300 to-amber-200"
        />
        <DayColumn 
            title="下午 (Afternoon)" 
            icon={Sunset} 
            items={grouped.afternoon} 
            bgGradient="bg-gradient-to-b from-sky-300 to-indigo-300"
        />
        <DayColumn 
            title="晚上 (Evening)" 
            icon={Moon} 
            items={grouped.evening} 
            bgGradient="bg-gradient-to-b from-indigo-400 to-purple-400"
        />
      </div>
      
      <div className="text-center text-gray-400 text-sm mt-8">
        点击任务卡片可直接修改内容 · 点击时钟图标顺延计划
      </div>
    </div>
  );
};

export default PlanDisplay;
