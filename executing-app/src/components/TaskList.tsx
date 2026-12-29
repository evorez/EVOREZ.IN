import { Check, Clock3, Trash2 } from 'lucide-react';
import type { Task } from '../types';
import { cn } from './ui';

export function TaskList({ tasks, onToggle, onDelete, onToggleSubtask, compact = false }: {
  tasks: Task[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  compact?: boolean;
}) {
  if (!tasks.length) return <div className="list-empty">Nothing scheduled here. Add a task to make space for what matters.</div>;
  return <div className={cn('task-list', compact && 'task-list-compact')}>{tasks.map((task) => <div className={cn('task-item', task.completed && 'task-complete')} key={task.id}>
    <button type="button" className="check-button" aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`} aria-pressed={task.completed} onClick={() => onToggle(task.id)}>{task.completed && <Check size={15} strokeWidth={3} />}</button>
    <div className="task-copy"><div className="task-title-row"><strong>{task.title}</strong><span className={cn('priority-dot', `priority-${task.priority}`)} title={`${task.priority} priority`} />{task.time && <span className="task-time"><Clock3 size={12} />{task.time}</span>}</div>
      {!compact && task.subtasks.length > 0 && <div className="subtask-list">{task.subtasks.map((subtask) => <button type="button" key={subtask.id} className={cn('subtask', subtask.done && 'is-done')} onClick={() => onToggleSubtask(task.id, subtask.id)}><span className="subtask-check">{subtask.done && <Check size={11} />}</span>{subtask.title}</button>)}</div>}
    </div>
    <button type="button" className="delete-button" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task.id)}><Trash2 size={15} /></button>
  </div>)}</div>;
}
