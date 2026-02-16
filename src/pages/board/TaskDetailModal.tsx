import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, Link } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import type { BoardTask, BoardColumn, Profile, TaskLabel } from '../../types';

const LABELS: { value: TaskLabel; color: string }[] = [
  { value: 'red', color: 'bg-rose-500' },
  { value: 'orange', color: 'bg-orange-500' },
  { value: 'yellow', color: 'bg-amber-400' },
  { value: 'green', color: 'bg-emerald-500' },
  { value: 'blue', color: 'bg-sky-500' },
  { value: 'teal', color: 'bg-teal-500' },
];

interface TaskDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: BoardTask | null;
  columns: BoardColumn[];
  designers: Profile[];
  onSave: (data: Partial<BoardTask>) => void;
  onDelete: (taskId: string) => void;
}

export default function TaskDetailModal({
  isOpen,
  onClose,
  task,
  columns,
  designers,
  onSave,
  onDelete,
}: TaskDetailModalProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<string>('medium');
  const [label, setLabel] = useState<TaskLabel | ''>('');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [columnId, setColumnId] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setPriority(task.priority);
      setLabel(task.label || '');
      setAssignedTo(task.assigned_to || '');
      setDueDate(task.due_date ? task.due_date.slice(0, 10) : '');
      setColumnId(task.column_id);
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setLabel('');
      setAssignedTo('');
      setDueDate('');
    }
  }, [task]);

  function handleSave() {
    if (!title.trim()) return;
    onSave({
      ...(task ? { id: task.id } : {}),
      title: title.trim(),
      description: description.trim() || null,
      priority: priority as BoardTask['priority'],
      label: (label || null) as TaskLabel | null,
      assigned_to: assignedTo || null,
      due_date: dueDate ? new Date(dueDate).toISOString() : null,
      column_id: columnId || undefined,
    });
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={task ? t('board.editTask') : t('board.addTask')}
      size="lg"
    >
      <div className="space-y-5">
        <div>
          <label className="label">{t('board.taskTitle')}</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('board.taskTitlePlaceholder')}
            autoFocus
          />
        </div>

        <div>
          <label className="label">{t('common.description')}</label>
          <textarea
            className="input min-h-[100px] resize-y"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('board.descriptionPlaceholder')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {task && (
            <div>
              <label className="label">{t('common.status')}</label>
              <select className="input" value={columnId} onChange={(e) => setColumnId(e.target.value)}>
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>{col.title}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="label">{t('common.priority')}</label>
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="low">{t('orders.priorityLow')}</option>
              <option value="medium">{t('orders.priorityMedium')}</option>
              <option value="high">{t('orders.priorityHigh')}</option>
              <option value="urgent">{t('orders.priorityUrgent')}</option>
            </select>
          </div>

          <div>
            <label className="label">{t('orders.assignedTo')}</label>
            <select className="input" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
              <option value="">{t('common.unassigned')}</option>
              {designers.map((d) => (
                <option key={d.id} value={d.id}>{d.full_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">{t('common.deadline')}</label>
            <input
              type="date"
              className="input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label">{t('board.label')}</label>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLabel('')}
              className={`w-8 h-8 rounded-lg border-2 transition-all flex items-center justify-center ${
                !label ? 'border-gray-400 bg-gray-100' : 'border-transparent bg-gray-100 hover:border-gray-300'
              }`}
            >
              {!label && <span className="text-gray-400 text-xs">x</span>}
            </button>
            {LABELS.map((l) => (
              <button
                key={l.value}
                onClick={() => setLabel(l.value)}
                className={`w-8 h-8 rounded-lg ${l.color} border-2 transition-all ${
                  label === l.value ? 'border-gray-800 scale-110 shadow-md' : 'border-transparent hover:scale-105'
                }`}
              />
            ))}
          </div>
        </div>

        {task?.orders && (
          <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 rounded-lg">
            <Link className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">
              {t('board.linkedOrder')}: <span className="font-medium">{task.orders.order_number}</span>
            </span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          {task ? (
            <button
              onClick={() => { onDelete(task.id); onClose(); }}
              className="btn-danger"
            >
              <Trash2 className="w-4 h-4" />
              {t('common.delete')}
            </button>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="btn-secondary">
              {t('common.cancel')}
            </button>
            <button onClick={handleSave} className="btn-primary" disabled={!title.trim()}>
              {t('common.save')}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
