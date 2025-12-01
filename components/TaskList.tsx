
import React from 'react';
import { TaskItem, TaskType } from '../types';
import { Trash2, Calendar, Book, Briefcase, ListTodo, Repeat, Clock, AlertCircle, Layers } from 'lucide-react';

interface TaskListProps {
  tasks: TaskItem[];
  onRemoveTask: (id: string) => void;
  onUpdateTask: (task: TaskItem) => void;
}

const TaskList: React.FC<TaskListProps> = ({ tasks, onRemoveTask, onUpdateTask }) => {
  const sections = [
    { type: TaskType.CLASS, label: 'Weekly Schedule', icon: Calendar },
    { type: TaskType.PROJECT, label: 'Projects & Exams', icon: Briefcase },
    { type: TaskType.HOMEWORK, label: 'Homework', icon: Book },
    { type: TaskType.ROUTINE, label: 'Routines', icon: ListTodo },
  ];

  const dayLabels = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="space-y-6 pb-20">
      {sections.map(section => {
        const sectionTasks = tasks.filter(t => t.type === section.type);
        if (sectionTasks.length === 0) return null;

        return (
          <div key={section.type} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
              <section.icon className="w-4 h-4 text-gray-500" />
              <h3 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">{section.label}</h3>
              <span className="text-xs bg-white px-2 py-0.5 rounded-full border border-gray-200 text-gray-500">
                {sectionTasks.length}
              </span>
            </div>
            
            <div className="divide-y divide-gray-50">
              {sectionTasks.map(task => (
                <div key={task.id} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between group">
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className={`font-medium text-gray-900 truncate ${task.isCompleted ? 'line-through text-gray-400' : ''}`}>
                        {task.title}
                      </h4>
                      {task.details && (
                          <span className="text-xs text-gray-500 truncate max-w-[150px] border-l pl-2 border-gray-300">
                             {task.details}
                          </span>
                      )}
                      {task.deadline && (
                         <span className="text-[10px] font-bold bg-red-50 text-red-600 px-1.5 py-0.5 rounded flex items-center gap-1">
                           <AlertCircle className="w-3 h-3" /> {task.deadline}
                         </span>
                      )}
                    </div>
                    
                    <div className="text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
                       {task.fixedTime && (
                         <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {task.fixedTime}</span>
                       )}
                       {task.recurrence === 'weekly' && task.recurrenceDays && (
                         <span className="flex items-center gap-1">
                            <Repeat className="w-3 h-3" /> 
                            {task.recurrenceDays
                                .slice()
                                .sort((a,b) => (a===0?7:a) - (b===0?7:b))
                                .map(d => dayLabels[d]).join(', ')}
                         </span>
                       )}
                       {task.frequencyCount && (
                         <span className="flex items-center gap-1"><Repeat className="w-3 h-3" /> {task.frequencyCount}x / week</span>
                       )}
                       {task.sessionsRequired && task.sessionsRequired > 1 && (
                         <span className="flex items-center gap-1 text-primary"><Layers className="w-3 h-3" /> Needs {task.sessionsRequired} sessions</span>
                       )}
                    </div>
                    
                    {/* Project Progress */}
                    {task.type === TaskType.PROJECT && (
                      <div className="mt-2 w-32 h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${task.progress || 0}%` }} />
                      </div>
                    )}
                  </div>
                  
                  <button 
                    onClick={() => onRemoveTask(task.id)}
                    className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TaskList;
