import {
  Circle,
  CircleDot,
  CloudLightning,
  Clover,
  Coffee,
  Compass,
  Crown,
  Diamond,
  Disc,
  Disc3,
  Eye,
  Feather,
  Flame,
  FlameKindling,
  Flower2,
  Hand,
  Hourglass,
  Infinity as InfinityIcon,
  Lamp,
  Map as MapIcon,
  Navigation,
  Navigation2,
  Nut,
  Orbit,
  Package,
  Paperclip,
  PenTool,
  Pencil,
  Puzzle,
  Shirt,
  Spline,
  Sprout,
  Sword,
  Swords,
  TreeDeciduous,
  Trophy,
  Wind,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { COLLECTIBLE_SVGS } from "./collectible-svgs.js";

export const COLLECTIBLE_ICONS = {
  "paperclip": Paperclip,
  "clover": Clover,
  "circle-dot": CircleDot,
  "spline": Spline,
  "pencil": Pencil,
  "disc-3": Disc3,
  "coffee": Coffee,
  "nut": Nut,
  "circle": Circle,
  "compass": Compass,
  "feather": Feather,
  "flower-2": Flower2,
  "flame-kindling": FlameKindling,
  "shirt": Shirt,
  "navigation": Navigation,
  "navigation-2": Navigation2,
  "wind": Wind,
  "lamp": Lamp,
  "disc": Disc,
  "puzzle": Puzzle,
  "map": MapIcon,
  "hand": Hand,
  "cloud-lightning": CloudLightning,
  "crown": Crown,
  "pen-tool": PenTool,
  "sword": Sword,
  "hourglass": Hourglass,
  "flame": Flame,
  "tree-deciduous": TreeDeciduous,
  "orbit": Orbit,
  "eye": Eye,
  "swords": Swords,
  "diamond": Diamond,
  "sprout": Sprout,
  "trophy": Trophy,
  "infinity": InfinityIcon,
};

export function collectibleIcon(item) {
  return COLLECTIBLE_ICONS[item?.icon] ?? Package;
}

export function CollectibleIcon({ item, className, ...props }) {
  const svg = item?.id ? COLLECTIBLE_SVGS[item.id] : null;
  if (svg) {
    return (
      <span
        {...props}
        aria-hidden="true"
        className={cn("inline-flex shrink-0 [&>svg]:block [&>svg]:size-full", className)}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  }

  const Icon = COLLECTIBLE_ICONS[item?.icon] ?? Package;
  return <Icon aria-hidden="true" className={className} {...props} />;
}
