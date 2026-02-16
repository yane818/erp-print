import { useTranslation } from 'react-i18next';
import { Clock, GripVertical, User } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';
import type { BoardTask } from '../../types';

const labelColors: Record<string, string> = {
  red: 'bg-rose-500',
  orange: 'bg-orange-500',
  yellow: 'bg-amber-400',
  green: 'bg-emerald-500',
  blue: 'bg-sky-500',
  teal: 'bg-teal-500',
};

const priorityDots: Record<string, string> = {
  low: 'bg-gray-400',
  medium: 'bg-blue-500',
  high: 'bg-orange-500',
  urgent: 'bg-rose-500',
};

interface TaskCardProps {
  task: BoardTask;
  onClick: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: (e: React.DragEvent) => void;
}

export default function TaskCard({ task, onClick, onDragStart, onDragEnd }: TaskCardProps) {
  const { t } = useTranslation();

  const isOverdue = task.due_date && isPast(new Date(task.due_date)) && !isToday(new Date(task.due_date));
  const isDueToday = task.due_date && isToday(new Date(task.due_date));

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      className="group bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:border-gray-300 transition-all duration-150 cursor-pointer select-none"
    >
      {task.label && (
        <div className={`h-1.5 rounded-t-lg ${labelColors[task.label]}`} />
      )}

      <div className="p-3">
        <div className="flex items-start gap-2">
          <GripVertical className="w-4 h-4 text-gray-300 mt-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 leading-snug">{task.title}</p>
            {task.description && (
              <p className="text-xs text-gray-500 mt-1 line-clamp-2">{task.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mt-2.5 gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${priorityDots[task.priority]}`} />
              <span className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">
                {t(`orders.priority${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}`)}
              </span>
            </div>

            {task.due_date && (
              <div className={`flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded ${
                isOverdue
                  ? 'bg-rose-50 text-rose-600'
                  : isDueToday
                    ? 'bg-amber-50 text-amber-600'
                    : 'text-gray-500'
              }`}>
                <Clock className="w-3 h-3" />
                {format(new Date(task.due_date), 'MMM d')}
              </div>
            )}
          </div>

          {task.profiles && (
            <div className="flex items-center gap-1 shrink-0" title={task.profiles.full_name}>
              <div className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center">
                <User className="w-3 h-3 text-gray-500" />
              </div>
            </div>
          )}
        </div>

        {task.orders && (
          <div className="mt-2 px-2 py-1 bg-gray-50 rounded text-[10px] font-medium text-gray-500 truncate">
            {task.orders.order_number}
          </div>
        )}
      </div>
    </div>
  );
}
