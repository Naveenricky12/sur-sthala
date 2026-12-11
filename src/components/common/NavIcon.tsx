import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Clock,
  Compass,
  Disc3,
  Ear,
  Layers,
  LayoutDashboard,
  Mic,
  Music2,
  Piano,
  Settings,
  Sliders,
  Sparkles,
  Timer,
  Waves,
  Wind,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Sparkles,
  Disc3,
  Timer,
  Mic,
  Waves,
  Wind,
  Activity,
  Piano,
  Sliders,
  Music2,
  Compass,
  Layers,
  BookOpen,
  Ear,
  Clock,
  BarChart3,
  Settings,
};

export const NavIcon: React.FC<{ name: string; className?: string }> = ({ name, className = 'w-4 h-4' }) => {
  const Icon = ICON_MAP[name] ?? Music2;
  return <Icon className={className} />;
};
