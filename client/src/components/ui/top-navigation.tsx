import { useLocation } from "wouter";
import { Bell, Home, Settings, Sun } from "lucide-react";

export type NavItem = {
  icon: React.ReactNode;
  onClick: () => void;
  label: string;
  position?: number; // Add position for custom ordering
};

interface TopNavigationProps {
  items?: NavItem[];
  className?: string;
}

export function TopNavigation({ items = [], className = "" }: TopNavigationProps) {
  const [, navigate] = useLocation();

  // Default items that can be overridden
  const defaultItems: NavItem[] = [
    {
      icon: <Bell className="h-6 w-6" />,
      onClick: () => navigate("/notifications"),
      label: "Notifications"
    },
    {
      icon: <Settings className="h-6 w-6" />,
      onClick: () => navigate("/settings"),
      label: "Settings"
    }
  ];

  const navigationItems = items.length > 0 ? items : defaultItems;

  // Sort items by position if provided
  const sortedItems = [...navigationItems].sort((a, b) => {
    if (a.position !== undefined && b.position !== undefined) {
      return a.position - b.position;
    }
    if (a.position !== undefined) return -1;
    if (b.position !== undefined) return 1;
    return 0;
  });

  return (
    <nav className={`sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 ${className}`}>
      <div className="flex h-14 items-center justify-end px-4">
        {sortedItems.map((item, index) => (
          <button
            key={index}
            onClick={item.onClick}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background hover:bg-accent hover:text-accent-foreground h-10 w-10"
            title={item.label}
          >
            {item.icon}
          </button>
        ))}
      </div>
    </nav>
  );
}