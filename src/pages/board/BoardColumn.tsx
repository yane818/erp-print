import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, MoreHorizontal } from 'lucide-react';
import type { BoardColumn as BoardColumnType, BoardTask } from '../../types';
import TaskCard from './TaskCard';

interface BoardColumnProps {
  column: BoardColumnType;
  tasks: BoardTask[];
  onTaskClick: (task: BoardTask) => void;
  onAddTask: (columnId: string) => void;
  onDragStart: (e: React.DragEvent, task: BoardTask) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, columnId: string) => void;
  isDropTarget: boolean;
}

export default function BoardColumn({
  column,
  tasks,
  onTaskClick,
  onAddTask,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  isDropTarget,
}: BoardColumnProps) {
  const { t } = useTranslation();
  const [isHovering, setIsHovering] = useState(false);

  return (
    <div
      className={`flex flex-col w-[320px] min-w-[320px] rounded-xl transition-all duration-200 ${
        isDropTarget ? 'ring-2 ring-teal-400 ring-offset-2' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver(e);
      }}
      onDrop={(e) => onDrop(e, column.id)}
      onDragEnter={() => setIsHovering(true)}
      onDragLeave={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX;
        const y = e.clientY;
        if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
          setIsHovering(false);
        }
      }}
    >
      <div className="flex items-center justify-between px-3 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: column.color }} />
          <h3 className="text-sm font-semibold text-gray-800">{column.title}</h3>
          <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={() => onAddTask(column.id)}
          className="p-1 rounded-md hover:bg-gray-200 transition-colors text-gray-400 hover:text-gray-600"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div
        className={`flex-1 px-2 pb-2 space-y-2 min-h-[120px] rounded-lg transition-colors duration-150 ${
          isDropTarget && isHovering ? 'bg-teal-50/60' : 'bg-gray-100/60'
        }`}
        style={{ maxHeight: 'calc(100vh - 220px)', overflowY: 'auto' }}
      >
        {tasks.length === 0 && (
          <div className="flex items-center justify-center h-24 text-xs text-gray-400">
            {t('board.emptyColumn')}
          </div>
        )}

        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onClick={() => onTaskClick(task)}
            onDragStart={(e) => onDragStart(e, task)}
            onDragEnd={onDragEnd}
          />
        ))}
      </div>
    </div>
  );
}
