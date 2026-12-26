import {
  BrainIcon, BrowserIcon, CakeIcon, CameraIcon, ChartLineIcon, ChatsCircleIcon, CloudIcon, CoffeeIcon, CookingPotIcon, DatabaseIcon,
  DeviceMobileIcon, DiscoBallIcon, FileCppIcon, FileJsIcon, FilePyIcon, FilmSlateIcon, GitBranchIcon, GuitarIcon, LayoutIcon,
  MegaphoneIcon, MicrophoneStageIcon, PaletteIcon, PencilLineIcon, PersonSimpleTaiChiIcon, PianoKeysIcon, PlantIcon,
  PresentationIcon, ShieldCheckIcon, SparkleIcon, TableIcon, TextAaIcon, TranslateIcon, TreeStructureIcon,
} from '@phosphor-icons/react';

// First match wins. Admins can add any skill, so these look for a word inside
// the name, and anything unknown gets the sparkle.
const ICONS = [
  [/guitar/, GuitarIcon, 'music'],
  [/keyboard|piano/, PianoKeysIcon, 'music'],
  [/sing/, MicrophoneStageIcon, 'music'],
  [/python/, FilePyIcon, 'tech'],
  [/javascript/, FileJsIcon, 'tech'],
  [/java/, CoffeeIcon, 'tech'],
  [/c\+\+/, FileCppIcon, 'tech'],
  [/data struct|algorithm/, TreeStructureIcon, 'tech'],
  [/data sci|data anal/, ChartLineIcon, 'tech'],
  [/machine learn|artificial/, BrainIcon, 'tech'],
  [/app dev|android/, DeviceMobileIcon, 'tech'],
  [/sql|database/, DatabaseIcon, 'tech'],
  [/ui\/ux/, LayoutIcon, 'tech'],
  [/cyber/, ShieldCheckIcon, 'tech'],
  [/cloud/, CloudIcon, 'tech'],
  [/github/, GitBranchIcon, 'tech'],
  [/web|program|coding/, BrowserIcon, 'tech'],
  [/excel|sheet/, TableIcon, 'tech'],
  [/photo/, CameraIcon, 'creative'],
  [/video|film/, FilmSlateIcon, 'creative'],
  [/graphic|design|paint/, PaletteIcon, 'creative'],
  [/draw|sketch/, PencilLineIcon, 'creative'],
  [/english/, ChatsCircleIcon, 'languages'],
  [/hindi/, TextAaIcon, 'languages'],
  [/french|language/, TranslateIcon, 'languages'],
  [/yoga/, PersonSimpleTaiChiIcon, 'fitness'],
  [/danc/, DiscoBallIcon, 'fitness'],
  [/bak|cake/, CakeIcon, 'lifestyle'],
  [/cook/, CookingPotIcon, 'lifestyle'],
  [/garden|plant/, PlantIcon, 'lifestyle'],
  [/speaking/, PresentationIcon, 'career'],
  [/market/, MegaphoneIcon, 'career'],
];

const CATEGORIES = ['music', 'tech', 'creative', 'languages', 'fitness', 'lifestyle', 'career'];

// The colours of a skill, see .cat-music and the others in index.css. Pages that
// know the category pass it, the others go by the name.
export function categoryClass(name, category) {
  const known = category?.toLowerCase() ?? ICONS.find(([pattern]) => pattern.test(name.toLowerCase()))?.[2];
  return `cat-${CATEGORIES.includes(known) ? known : 'other'}`;
}

// hasTile: on a small square in the colour of the category.
export default function SkillIcon({ name, category, hasTile = false, className = '', ...props }) {
  const Icon = ICONS.find(([pattern]) => pattern.test(name.toLowerCase()))?.[1] ?? SparkleIcon;
  if (!hasTile) return <Icon aria-hidden="true" className={className} {...props} />;
  return (
    <span className={`skill-tile ${categoryClass(name, category)} ${className}`} aria-hidden="true">
      <Icon className="size-6" {...props} />
    </span>
  );
}
