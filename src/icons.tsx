import {
  PhoneIncoming,
  PhoneOutgoing,
  Workflow,
  AudioLines,
  Webhook,
  Zap,
  Diamond,
  Headphones,
  Code2,
  Layers,
  Globe,
  Plug,
  SlidersHorizontal,
  SquareFunction,
  Lock,
  ArrowLeft,
  ArrowRight,
  X,
  Plus,
  Circle,
  CircleDot,
  ChevronRight,
  ChevronDown,
  KeyRound,
  Braces,
  type LucideIcon,
} from 'lucide-react'

// One registry mapping every "topic" key used across the app to a Lucide icon.
export const ICONS: Record<string, LucideIcon> = {
  // lanes
  inbound: PhoneIncoming,
  pipeline: Workflow,
  events: AudioLines,
  outbound: PhoneOutgoing,
  callback: Webhook,
  // node kinds
  trigger: Zap,
  step: Diamond,
  event: Headphones,
  code: Code2,
  section: Layers,
  api: Globe,
  group: Layers,
  // palette categories
  integrations: Plug,
  sections: SlidersHorizontal,
  // palette items / misc
  'custom-fn': SquareFunction,
  'api-request': Globe,
  auth: KeyRound,
  json: Braces,
  lock: Lock,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  remove: X,
  add: Plus,
  off: Circle,
  on: CircleDot,
  'caret-right': ChevronRight,
  'caret-down': ChevronDown,
}

interface Props {
  name: string
  size?: number
  className?: string
  strokeWidth?: number
}

export function Icon({ name, size = 16, className, strokeWidth = 2 }: Props) {
  const Cmp = ICONS[name] ?? Diamond
  return <Cmp size={size} className={className} strokeWidth={strokeWidth} absoluteStrokeWidth />
}
