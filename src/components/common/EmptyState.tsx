import { FileSearch } from 'lucide-react';
interface Props { title?: string; message?: string; action?: React.ReactNode; }
export default function EmptyState({ title = 'No data found', message = 'Nothing to show here yet.', action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
        <FileSearch size={26} className="text-gray-400" />
      </div>
      <p className="font-semibold text-gray-600">{title}</p>
      <p className="text-sm text-gray-400 text-center max-w-xs">{message}</p>
      {action}
    </div>
  );
}
