
import React, { useState, useRef } from 'react';
import { TaskItem, TaskType, RecurrenceType } from '../types';
import { analyzeImageForTasks, blobToBase64 } from '../services/geminiService';
import { Plus, Image as ImageIcon, Loader2, Book, Calendar, Repeat, Briefcase, ListTodo, AlignLeft } from 'lucide-react';

interface InputSectionProps {
  onAddTasks: (tasks: TaskItem[]) => void;
}

const InputSection: React.FC<InputSectionProps> = ({ onAddTasks }) => {
  const [activeTab, setActiveTab] = useState<TaskType>(TaskType.CLASS);
  
  // Form State
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState(60);
  const [deadline, setDeadline] = useState('');
  const [frequency, setFrequency] = useState(1); // For Routines
  const [sessions, setSessions] = useState(1);   // For Homework/Projects
  const [recurrenceDays, setRecurrenceDays] = useState<number[]>([]);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleDay = (day: number) => {
    setRecurrenceDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    );
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newTask: TaskItem = {
      id: crypto.randomUUID(),
      title,
      type: activeTab,
      details: details.trim() || undefined,
      // Logic based on tab
      fixedTime: activeTab === TaskType.CLASS ? time : undefined,
      durationMinutes: duration,
      recurrence: activeTab === TaskType.CLASS ? 'weekly' : 'none',
      recurrenceDays: activeTab === TaskType.CLASS ? recurrenceDays : undefined,
      frequencyCount: activeTab === TaskType.ROUTINE ? frequency : undefined,
      sessionsRequired: (activeTab === TaskType.HOMEWORK || activeTab === TaskType.PROJECT) ? sessions : undefined,
      deadline: (activeTab === TaskType.HOMEWORK || activeTab === TaskType.PROJECT) ? deadline : undefined,
      progress: 0,
      isCompleted: false,
      milestones: []
    };

    onAddTasks([newTask]);
    // Reset form
    setTitle('');
    setDetails('');
    setRecurrenceDays([]);
    setTime('');
    setDeadline('');
    setSessions(1);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    try {
      const base64 = await blobToBase64(file);
      const extractedTasks = await analyzeImageForTasks(base64);
      onAddTasks(extractedTasks);
    } catch (error) {
      alert("Could not analyze image.");
    } finally {
      setIsAnalyzing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const tabs = [
    { id: TaskType.CLASS, label: 'Classes', icon: Calendar },
    { id: TaskType.ROUTINE, label: 'Daily Routine', icon: ListTodo },
    { id: TaskType.HOMEWORK, label: 'Homework', icon: Book },
    { id: TaskType.PROJECT, label: 'Projects', icon: Briefcase },
  ];

  // Week days starting from Monday
  const weekDays = [
    { id: 1, label: '一' },
    { id: 2, label: '二' },
    { id: 3, label: '三' },
    { id: 4, label: '四' },
    { id: 5, label: '五' },
    { id: 6, label: '六' },
    { id: 0, label: '日' },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
      {/* Tab Header */}
      <div className="flex border-b border-gray-100 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap
              ${activeTab === tab.id ? 'text-primary bg-primary/5 border-b-2 border-primary' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-6">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="space-y-3">
             <input
              type="text"
              placeholder={`Enter ${activeTab.toLowerCase()} title...`}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all text-lg"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            
            {/* Details Input for HW/Projects/Routines */}
            {(activeTab !== TaskType.CLASS) && (
                <div className="relative">
                    <AlignLeft className="absolute top-3 left-4 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Specific details (e.g. 'Chapter 1', 'Leg day', 'Drafting')..."
                        className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/10 text-sm"
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                    />
                </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Conditional Inputs based on Tab */}
            
            {activeTab === TaskType.CLASS && (
              <>
                <div className="sm:col-span-2">
                   <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">Days of Week</label>
                   <div className="flex gap-2">
                      {weekDays.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleDay(d.id)}
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all
                            ${recurrenceDays.includes(d.id) ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
                        >
                          {d.label}
                        </button>
                      ))}
                   </div>
                </div>
                <div>
                   <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Time Range</label>
                   <input
                    type="text"
                    placeholder="e.g. 14:00-15:30"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </>
            )}

            {activeTab === TaskType.ROUTINE && (
               <>
                 <div>
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Frequency (per week)</label>
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden w-min">
                        <button type="button" onClick={() => setFrequency(Math.max(1, frequency - 1))} className="px-3 py-2 hover:bg-gray-100">-</button>
                        <span className="px-3 font-medium min-w-[3rem] text-center">{frequency}</span>
                        <button type="button" onClick={() => setFrequency(Math.min(7, frequency + 1))} className="px-3 py-2 hover:bg-gray-100">+</button>
                    </div>
                 </div>
                 <div>
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Est. Duration (mins)</label>
                    <input
                      type="number"
                      value={duration}
                      onChange={(e) => setDuration(parseInt(e.target.value))}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                    />
                 </div>
               </>
            )}

            {(activeTab === TaskType.HOMEWORK || activeTab === TaskType.PROJECT) && (
                <>
                <div>
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Sessions Needed</label>
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden w-min bg-white">
                        <button type="button" onClick={() => setSessions(Math.max(1, sessions - 1))} className="px-3 py-2 hover:bg-gray-100">-</button>
                        <span className="px-3 font-medium min-w-[3rem] text-center">{sessions}</span>
                        <button type="button" onClick={() => setSessions(Math.min(20, sessions + 1))} className="px-3 py-2 hover:bg-gray-100">+</button>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">Split into {sessions} parts</p>
                </div>
                <div>
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Deadline</label>
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg text-gray-600"
                    />
                </div>
                </>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 bg-gray-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-gray-800 transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add to {activeTab === TaskType.CLASS ? 'Schedule' : activeTab.charAt(0) + activeTab.slice(1).toLowerCase() + 's'}
            </button>
            
            <div className="relative">
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" id="tab-upload" />
                <label htmlFor="tab-upload" className="h-full px-4 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-all text-gray-400 hover:text-primary">
                   {isAnalyzing ? <Loader2 className="w-6 h-6 animate-spin" /> : <ImageIcon className="w-6 h-6" />}
                </label>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default InputSection;
