// The one set of line icons for everything functional (DESIGN.md, "Icone"): lucide-react, stroke 2, 24px, bundled so
// it works offline. Rewards and celebrations keep the drawn FoodIcon illustrations instead (see foodTheme.ts).
import {
  BarChart3,
  BookOpen,
  Calendar,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flag,
  Flame,
  Fuel,
  Home,
  KeyRound,
  List,
  Lock,
  LogOut,
  Map,
  MapPin,
  Monitor,
  Moon,
  Navigation,
  Plane,
  Receipt,
  RefreshCw,
  Search,
  Share2,
  ShoppingBag,
  Smile,
  Sparkles,
  Star,
  Sun,
  TrainFront,
  Trash2,
  Trees,
  Users,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  map: Map,
  list: List,
  stats: BarChart3,
  users: Users,
  pin: MapPin,
  search: Search,
  check: Check,
  locate: Navigation,
  share: Share2,
  lock: Lock,
  key: KeyRound,
  chevronRight: ChevronRight,
  chevronLeft: ChevronLeft,
  calendar: Calendar,
  star: Star,
  monitor: Monitor,
  sun: Sun,
  moon: Moon,
  navigation: Navigation,
  eye: Eye,
  close: X,
  refresh: RefreshCw,
  book: BookOpen,
  logout: LogOut,
  flag: Flag,
  flame: Flame,
  plane: Plane,
  train: TrainFront,
  fuel: Fuel,
  car: Car,
  shoppingBag: ShoppingBag,
  sparkles: Sparkles,
  smile: Smile,
  trees: Trees,
  zap: Zap,
  receipt: Receipt,
  trash: Trash2,
};

export type IconName = keyof typeof ICONS;

interface Props {
  name: IconName;
  size?: number;
  /** Stroke width: 2 by default (2.1 in the nav) */
  stroke?: number;
  className?: string;
  /** A name for screen readers when the icon stands alone; otherwise it is hidden from them */
  label?: string;
}

/** A line icon in the current text colour */
export function Icon({ name, size = 24, stroke = 2, className, label }: Props) {
  const Lucide = ICONS[name];
  return (
    <Lucide
      size={size}
      strokeWidth={stroke}
      className={`inline-block flex-none ${className ?? ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
