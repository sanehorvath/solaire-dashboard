import { ListIcon, KanbanIcon } from '../icons';
import { classNames } from '../lib/format';

export type ViewMode = 'list' | 'kanban';

export function ViewToggle({ mode, onChange }: { mode: ViewMode; onChange: (m: ViewMode) => void }) {
  return (
    <div className="view-toggle" role="tablist" aria-label="Affichage">
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'list'}
        className={classNames(mode === 'list' && 'active')}
        onClick={() => onChange('list')}
      >
        <ListIcon /> <span>Liste</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'kanban'}
        className={classNames(mode === 'kanban' && 'active')}
        onClick={() => onChange('kanban')}
      >
        <KanbanIcon /> <span>Kanban</span>
      </button>
    </div>
  );
}
