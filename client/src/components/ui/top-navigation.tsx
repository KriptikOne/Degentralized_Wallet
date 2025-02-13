import { useLocation } from "wouter";
import { Bell, Home, Settings, Sun, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  horizontalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export type NavItem = {
  id: string;
  icon: React.ReactNode;
  onClick: () => void;
  label: string;
  position?: number;
};

interface TopNavigationProps {
  items?: NavItem[];
  className?: string;
  onReorder?: (items: NavItem[]) => void;
  onDelete?: (id: string) => void;
}

function SortableNavItem({ item }: { item: NavItem }) {
  const [isHolding, setIsHolding] = useState(false);
  const holdTimeout = 500; // 500ms hold time to show delete
  let holdTimer: NodeJS.Timeout;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 1 : 0,
  };

  const startHold = () => {
    holdTimer = setTimeout(() => {
      setIsHolding(true);
    }, holdTimeout);
  };

  const endHold = () => {
    clearTimeout(holdTimer);
    setIsHolding(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative"
      {...attributes}
      {...listeners}
      onMouseDown={startHold}
      onMouseUp={endHold}
      onTouchStart={startHold}
      onTouchEnd={endHold}
    >
      <button
        onClick={item.onClick}
        className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background hover:bg-accent hover:text-accent-foreground h-10 w-10"
        title={item.label}
      >
        {item.icon}
      </button>
      {isHolding && (
        <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-red-500 rounded-full p-1">
          <Trash2 className="h-4 w-4 text-white" />
        </div>
      )}
    </div>
  );
}

export function TopNavigation({ 
  items = [], 
  className = "",
  onReorder,
  onDelete
}: TopNavigationProps) {
  const [, navigate] = useLocation();
  const [activeId, setActiveId] = useState<string | null>(null);

  // Default items that can be overridden
  const defaultItems: NavItem[] = [
    {
      id: "notifications",
      icon: <Bell className="h-6 w-6" />,
      onClick: () => navigate("/notifications"),
      label: "Notifications"
    },
    {
      id: "settings",
      icon: <Settings className="h-6 w-6" />,
      onClick: () => navigate("/settings"),
      label: "Settings"
    }
  ];

  const [navigationItems, setNavigationItems] = useState<NavItem[]>(
    items.length > 0 ? items : defaultItems
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        delay: 100,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (over && active.id !== over.id) {
      const oldIndex = navigationItems.findIndex((item) => item.id === active.id);
      const newIndex = navigationItems.findIndex((item) => item.id === over.id);

      const newItems = arrayMove(navigationItems, oldIndex, newIndex);
      setNavigationItems(newItems);
      onReorder?.(newItems);
    }
  };

  return (
    <nav className={`sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 ${className}`}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex h-14 items-center justify-end px-4">
          <SortableContext
            items={navigationItems.map(item => item.id)}
            strategy={horizontalListSortingStrategy}
          >
            {navigationItems.map((item) => (
              <SortableNavItem key={item.id} item={item} />
            ))}
          </SortableContext>
        </div>
      </DndContext>
    </nav>
  );
}