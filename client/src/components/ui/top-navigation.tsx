import { useLocation } from "wouter";
import { Bell, Home, Settings, Sun } from "lucide-react";

export type NavItem = {
  icon: React.ReactNode;
  onClick: () => void;
  label: string;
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

  return (
    <div className={`flex justify-end space-x-4 p-4 ${className}`}>
      {navigationItems.map((item, index) => (
        <button
          key={index}
          onClick={item.onClick}
          className="p-2 hover:bg-primary/10 rounded-full transition-colors"
          title={item.label}
        >
          {item.icon}
        </button>
      ))}
    </div>
  );
}
