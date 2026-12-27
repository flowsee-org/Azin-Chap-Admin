import {
  Award,
  BadgeCheck,
  Boxes,
  Briefcase,
  Building2,
  Factory,
  GitBranch,
  Layers,
  Mail,
  Newspaper,
  PackageOpen,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

const SECTION_ICONS: Record<string, LucideIcon> = {
  ShieldCheck,
  Sparkles,
  Layers,
  GitBranch,
  Building2,
  BadgeCheck,
  Boxes,
  PackageOpen,
  Briefcase,
  Newspaper,
  Award,
  Factory,
  Mail,
};

export function sectionIcon(name?: string | null): LucideIcon {
  return (name && SECTION_ICONS[name]) || Layers;
}
