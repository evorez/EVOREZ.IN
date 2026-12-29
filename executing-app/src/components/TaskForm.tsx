import { useEffect, useState, type FormEvent } from 'react';
import { useDemo } from '../store';
import { shiftDate, todayKey, uid } from '../demo';
import type { Priority, Task } from '../types';
import { Button, Modal } from './ui';

export function TaskForm({ open, onClose, defaultDate = todayKey() }: { open: boolean; onClose: () => void; defaultDate?: string }) {
  const { update, notify } = useDemo();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [subtasks, setSubtasks] = useState('');

  useEffect(() => {
    if (open) { setTitle(''); setDate(defaultDate); setTime(''); setPriority('medium'); setSubtasks(''); }
  }, [open, defaultDate]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const task: Task = {
      id: uid('task'), title: title.trim(), date: date || shiftDate(todayKey(), 0), time: time || undefined,
      completed: false, priority,
      subtasks: subtasks.split(',').map((item) => item.trim()).filter(Boolean).map((item) => ({ id: uid('subtask'), title: item, done: false })),
    };
    update((current) => ({ ...current, tasks: [...current.tasks, task], selectedDate: task.date }));
    notify('Task added to your demo plan');
    onClose();
  };

  return <Modal open={open} onClose={onClose} title="Add a task"><form className="form-stack" onSubmit={submit}>
    <label className="field"><span>Task name</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What needs to happen?" required /></label>
    <div className="form-grid"><label className="field"><span>Date</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label><label className="field"><span>Time <small>optional</small></span><input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label></div>
    <label className="field"><span>Priority</span><select value={priority} onChange={(event) => setPriority(event.target.value as Priority)}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
    <label className="field"><span>Subtasks <small>comma separated</small></span><input value={subtasks} onChange={(event) => setSubtasks(event.target.value)} placeholder="Outline, draft, review" /></label>
    <div className="modal-actions"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" type="submit">Add task</Button></div>
  </form></Modal>;
}
