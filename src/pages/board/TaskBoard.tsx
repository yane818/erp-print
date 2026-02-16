import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Kanban, Search, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import type { BoardColumn as BoardColumnType, BoardTask, Profile } from '../../types';
import BoardColumn from './BoardColumn';
import TaskDetailModal from './TaskDetailModal';

export default function TaskBoard() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const [columns, setColumns] = useState<BoardColumnType[]>([]);
  const [tasks, setTasks] = useState<BoardTask[]>([]);
  const [designers, setDesigners] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<BoardTask | null>(null);
  const [activeColumnId, setActiveColumnId] = useState('');

  const [draggedTask, setDraggedTask] = useState<BoardTask | null>(null);
  const [dropTargetColumn, setDropTargetColumn] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    const [colRes, taskRes, designerRes] = await Promise.all([
      supabase
        .from('board_columns')
        .select('*')
        .order('position'),
      supabase
        .from('board_tasks')
        .select('*, profiles:assigned_to(id, full_name, role, avatar_url), orders:order_id(id, order_number)')
        .order('position'),
      supabase
        .from('profiles')
        .select('*'),
    ]);

    if (colRes.data) setColumns(colRes.data);
    if (taskRes.data) setTasks(taskRes.data as BoardTask[]);
    if (designerRes.data) setDesigners(designerRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function getFilteredTasks(columnId: string) {
    return tasks
      .filter((t) => t.column_id === columnId)
      .filter((t) => !search || t.title.toLowerCase().includes(search.toLowerCase()))
      .filter((t) => !filterPriority || t.priority === filterPriority)
      .filter((t) => !filterAssignee || t.assigned_to === filterAssignee)
      .sort((a, b) => a.position - b.position);
  }

  function handleDragStart(e: React.DragEvent, task: BoardTask) {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '0.5';
    }
  }

  function handleDragEnd(e: React.DragEvent) {
    setDraggedTask(null);
    setDropTargetColumn(null);
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '1';
    }
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
  }

  async function handleDrop(_e: React.DragEvent, targetColumnId: string) {
    if (!draggedTask) return;
    setDropTargetColumn(null);

    if (draggedTask.column_id === targetColumnId) return;

    const targetTasks = tasks.filter((t) => t.column_id === targetColumnId);
    const newPosition = targetTasks.length;

    setTasks((prev) =>
      prev.map((t) =>
        t.id === draggedTask.id
          ? { ...t, column_id: targetColumnId, position: newPosition }
          : t
      )
    );

    await supabase
      .from('board_tasks')
      .update({ column_id: targetColumnId, position: newPosition })
      .eq('id', draggedTask.id);

    setDraggedTask(null);
  }

  function handleTaskClick(task: BoardTask) {
    setSelectedTask(task);
    setActiveColumnId(task.column_id);
    setModalOpen(true);
  }

  function handleAddTask(columnId: string) {
    setSelectedTask(null);
    setActiveColumnId(columnId);
    setModalOpen(true);
  }

  async function handleSaveTask(data: Partial<BoardTask>) {
    if (data.id) {
      const { id, profiles, orders, ...updateData } = data as BoardTask;
      await supabase.from('board_tasks').update(updateData).eq('id', id);
    } else {
      const tasksInColumn = tasks.filter((t) => t.column_id === activeColumnId);
      await supabase.from('board_tasks').insert({
        title: data.title,
        description: data.description,
        priority: data.priority || 'medium',
        label: data.label,
        assigned_to: data.assigned_to,
        due_date: data.due_date,
        column_id: activeColumnId,
        position: tasksInColumn.length,
        created_by: user?.id,
      });
    }
    fetchData();
  }

  async function handleDeleteTask(taskId: string) {
    await supabase.from('board_tasks').delete().eq('id', taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center">
            <Kanban className="w-5 h-5 text-teal-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{t('board.title')}</h1>
            <p className="text-sm text-gray-500">{t('board.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input ps-9"
            placeholder={t('board.searchTasks')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input w-auto min-w-[140px]"
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
        >
          <option value="">{t('common.allPriorities')}</option>
          <option value="low">{t('orders.priorityLow')}</option>
          <option value="medium">{t('orders.priorityMedium')}</option>
          <option value="high">{t('orders.priorityHigh')}</option>
          <option value="urgent">{t('orders.priorityUrgent')}</option>
        </select>
        <select
          className="input w-auto min-w-[140px]"
          value={filterAssignee}
          onChange={(e) => setFilterAssignee(e.target.value)}
        >
          <option value="">{t('board.allMembers')}</option>
          {designers.map((d) => (
            <option key={d.id} value={d.id}>{d.full_name}</option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-x-auto pb-4">
        <div className="flex gap-4 min-h-[400px]">
          {columns.map((column) => (
            <BoardColumn
              key={column.id}
              column={column}
              tasks={getFilteredTasks(column.id)}
              onTaskClick={handleTaskClick}
              onAddTask={handleAddTask}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              isDropTarget={dropTargetColumn === column.id || (!!draggedTask && draggedTask.column_id !== column.id)}
            />
          ))}
        </div>
      </div>

      <TaskDetailModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setSelectedTask(null); }}
        task={selectedTask}
        columns={columns}
        designers={designers}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />
    </div>
  );
}
