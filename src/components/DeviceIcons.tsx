import {
  Tv,
  HardDrive,
  Box,
  Disc,
  Wind,
  Projector,
  Speaker,
  Fan,
  Camera,
  Lightbulb,
  Sparkles,
  Droplets,
  Flame,
  Bot,
  Blinds,
  Power,
  VolumeX,
  Plus,
  Minus,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  Menu,
  ArrowLeft,
  Play,
  Pause,
  Rewind,
  SkipBack,
  SkipForward,
  Info,
  Subtitles,
  RotateCcw,
  Calendar,
  LogIn,
  MoveVertical,
  Leaf,
  Zap,
  Moon,
  Clock,
  Sun,
  Radio,
  Sliders,
  Activity,
  EyeOff,
  Snowflake,
  Focus,
  Maximize,
  CornerUpLeft,
  Star,
  Square,
  Circle,
  X,
} from 'lucide-react';
import { DeviceType } from '../types/remote';

export function DeviceCategoryIcon({
  type,
  className = 'w-6 h-6',
}: {
  type: DeviceType;
  className?: string;
}) {
  switch (type) {
    case 'TV':
      return <Tv className={className} />;
    case 'Set Top Box':
      return <HardDrive className={className} />;
    case 'TV Box':
      return <Box className={className} />;
    case 'DVD':
      return <Disc className={className} />;
    case 'Air Conditioner':
      return <Wind className={className} />;
    case 'Projector':
      return <Projector className={className} />;
    case 'Stereo Amplifier':
      return <Speaker className={className} />;
    case 'Electric Fan':
      return <Fan className={className} />;
    case 'SLR Camera':
      return <Camera className={className} />;
    case 'Lamp':
      return <Lightbulb className={className} />;
    case 'Air Cleaner':
      return <Sparkles className={className} />;
    case 'Water Heater':
      return <Droplets className={className} />;
    case 'Electric Heater':
      return <Flame className={className} />;
    case 'Robot Vacuum':
      return <Bot className={className} />;
    case 'Motorized Curtains':
      return <Blinds className={className} />;
    default:
      return <Tv className={className} />;
  }
}

export function renderRemoteKeyIcon(icon?: string, className = 'w-4 h-4') {
  if (!icon) return null;
  if (/[^\u0000-\u007F]/.test(icon)) {
    return <span className="text-base leading-none">{icon}</span>;
  }
  switch (icon) {
    case 'power': return <Power className={className} />;
    case 'volume-x': return <VolumeX className={className} />;
    case 'plus': return <Plus className={className} />;
    case 'minus': return <Minus className={className} />;
    case 'chevron-up': return <ChevronUp className={className} />;
    case 'chevron-down': return <ChevronDown className={className} />;
    case 'chevron-left': return <ChevronLeft className={className} />;
    case 'chevron-right': return <ChevronRight className={className} />;
    case 'home': return <Home className={className} />;
    case 'menu': return <Menu className={className} />;
    case 'arrow-left': return <ArrowLeft className={className} />;
    case 'play': return <Play className={className} />;
    case 'pause': return <Pause className={className} />;
    case 'rewind': return <Rewind className={className} />;
    case 'skip-back': return <SkipBack className={className} />;
    case 'skip-forward': return <SkipForward className={className} />;
    case 'info': return <Info className={className} />;
    case 'subtitles': return <Subtitles className={className} />;
    case 'rotate-ccw': return <RotateCcw className={className} />;
    case 'calendar': return <Calendar className={className} />;
    case 'log-in': return <LogIn className={className} />;
    case 'wind': return <Wind className={className} />;
    case 'fan': return <Fan className={className} />;
    case 'move-vertical': return <MoveVertical className={className} />;
    case 'leaf': return <Leaf className={className} />;
    case 'zap': return <Zap className={className} />;
    case 'moon': return <Moon className={className} />;
    case 'clock': return <Clock className={className} />;
    case 'sun': return <Sun className={className} />;
    case 'radio': return <Radio className={className} />;
    case 'sliders': return <Sliders className={className} />;
    case 'tv': return <Tv className={className} />;
    case 'disc': return <Disc className={className} />;
    case 'speaker': return <Speaker className={className} />;
    case 'activity': return <Activity className={className} />;
    case 'eye-off': return <EyeOff className={className} />;
    case 'snowflake': return <Snowflake className={className} />;
    case 'focus': return <Focus className={className} />;
    case 'maximize': return <Maximize className={className} />;
    case 'corner-up-left': return <CornerUpLeft className={className} />;
    case 'star': return <Star className={className} />;
    case 'square': return <Square className={className} />;
    case 'circle': return <Circle className={className} />;
    case 'camera': return <Camera className={className} />;
    case 'flame': return <Flame className={className} />;
    case 'sparkles': return <Sparkles className={className} />;
    case 'x': return <X className={className} />;
    default: return null;
  }
}
