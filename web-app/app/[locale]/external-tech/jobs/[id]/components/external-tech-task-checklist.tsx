'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Circle, Camera, Loader2, AlertTriangle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { updateTaskStatusAction } from '@/actions/jobs';

interface TaskItem {
  id: string;
  title: string;
  description?: string | null;
  isMandatory: boolean;
  requiredMedia: string;
  sortOrder: number;
  status: string;
  notes?: string | null;
  completedAt?: string | null;
  mediaAssets?: { id: string; url: string; type: string }[];
}

export function ExternalTechTaskChecklist({ jobId, tasks: initialTasks }: { jobId: string; tasks: TaskItem[] }) {
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  const [isPending, startTransition] = useTransition();
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);
  
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  const handleToggle = (taskId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    setPendingTaskId(taskId);
    
    startTransition(async () => {
      const res = await updateTaskStatusAction(jobId, taskId, newStatus as 'completed' | 'pending');
      if (res.success) {
        setTasks(prev => prev.map(t => 
          t.id === taskId 
            ? { ...t, status: newStatus, completedAt: newStatus === 'completed' ? new Date().toISOString() : null }
            : t
        ));
        toast.success(newStatus === 'completed' ? 'Task completed' : 'Task reopened');
      } else {
        toast.error(res.error || 'Failed to update task');
      }
      setPendingTaskId(null);
    });
  };

  if (totalCount === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Task Checklist</h3>
        <p className="text-sm text-slate-500 text-center py-4">No tasks configured for this job.</p>
      </div>
    );
  }

  return (
    <div className="bg-white overflow-hidden -mx-5 -mb-5 px-5 pb-5">
      {/* Header with progress */}
      <div className="py-4 border-b border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Task Checklist</h3>
          <span className="text-sm font-bold text-slate-700">{completedCount}/{totalCount}</span>
        </div>
        <Progress value={progress} className="h-2" />
        {completedCount === totalCount && totalCount > 0 && (
          <p className="text-xs font-semibold text-emerald-600 mt-2 flex items-center gap-1">
            <CheckCircle2 size={14} /> All tasks completed!
          </p>
        )}
      </div>

      {/* Task list */}
      <div className="divide-y divide-slate-100">
        {tasks.map((task, index) => {
          const isCompleted = task.status === 'completed';
          const isUpdating = isPending && pendingTaskId === task.id;

          return (
            <div 
              key={task.id}
              className={`p-5 transition-colors ${isCompleted ? 'bg-emerald-50/40' : 'hover:bg-slate-50/50'}`}
            >
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center gap-2 mt-0.5">
                  <button
                    onClick={() => handleToggle(task.id, task.status)}
                    disabled={isUpdating || (task.requiredMedia !== 'none' && task.status !== 'completed' && (!task.mediaAssets || task.mediaAssets.length === 0))}
                    className="shrink-0"
                  >
                    {isUpdating ? (
                      <Loader2 size={22} className="animate-spin text-slate-400" />
                    ) : isCompleted ? (
                      <CheckCircle2 size={22} className="text-emerald-500" />
                    ) : (
                      <Circle size={22} className={`transition-colors ${task.requiredMedia !== 'none' && (!task.mediaAssets || task.mediaAssets.length === 0) ? 'text-slate-200 cursor-not-allowed' : 'text-slate-300 hover:text-slate-500'}`} />
                    )}
                  </button>
                  
                  {/* Camera Button for mandatory media */}
                  {!isCompleted && task.requiredMedia !== 'none' && (
                    <div className="relative">
                      <input 
                        type="file" 
                        accept="image/*" 
                        capture="environment"
                        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                        onChange={async (e) => {
                          if (e.target.files && e.target.files[0]) {
                            // Mock photo upload
                            setPendingTaskId(task.id);
                            toast.info('Uploading photo...');
                            await new Promise(r => setTimeout(r, 1000)); // Simulate upload delay
                            
                            const dummyUrl = URL.createObjectURL(e.target.files[0]);
                            
                            setTasks(prev => prev.map(t => {
                              if (t.id === task.id) {
                                const newAssets = [...(t.mediaAssets || []), { id: Math.random().toString(), url: dummyUrl, type: 'image' }];
                                return { ...t, mediaAssets: newAssets };
                              }
                              return t;
                            }));
                            setPendingTaskId(null);
                            toast.success('Photo uploaded successfully');
                          }
                        }}
                      />
                      <button type="button" className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-100 transition-colors">
                        <Camera size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-slate-400">#{index + 1}</span>
                    {task.isMandatory && (
                      <span className="text-[9px] font-bold uppercase tracking-wider bg-red-50 text-red-600 px-1.5 py-0.5 rounded">
                        Required
                      </span>
                    )}
                    {task.requiredMedia !== 'none' && (
                      <span className="text-[9px] font-bold uppercase tracking-wider bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                        <Camera size={10} /> Photo
                      </span>
                    )}
                  </div>
                  <p className={`text-sm font-semibold ${isCompleted ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                    {task.title}
                  </p>
                  {task.description && (
                    <p className={`text-xs mt-1 ${isCompleted ? 'text-slate-400' : 'text-slate-500'}`}>
                      {task.description}
                    </p>
                  )}

                  {/* Media preview */}
                  {task.mediaAssets && task.mediaAssets.length > 0 && (
                    <div className="flex gap-2 mt-3">
                      {task.mediaAssets.map(asset => (
                        <div key={asset.id} className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={asset.url} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mandatory tasks warning */}
      {tasks.some(t => t.isMandatory && t.status !== 'completed') && (
        <div className="px-6 py-4 border-t border-amber-200 bg-amber-50/60">
          <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
            <AlertTriangle size={14} />
            Complete all required tasks before finishing the job.
          </p>
        </div>
      )}
    </div>
  );
}
