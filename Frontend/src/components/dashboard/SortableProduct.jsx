import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export default function SortableProduct({ id, disabled, children }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });

    return (
        <div
            ref={setNodeRef}
            className={`draggable-wrapper${isDragging ? ' dragging' : ''}`}
            style={{ transform: CSS.Translate.toString(transform), transition, zIndex: isDragging ? 20 : undefined }}
        >
            {children({ dragHandleProps: { ...attributes, ...listeners } })}
        </div>
    );
}
