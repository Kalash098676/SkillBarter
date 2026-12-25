import {
  BrowserIcon, CakeIcon, CameraIcon, ChatsCircleIcon, CookingPotIcon, DiscoBallIcon, FilePyIcon, FilmSlateIcon, GuitarIcon,
  MegaphoneIcon, MicrophoneStageIcon, PaletteIcon, PencilLineIcon, PersonSimpleTaiChiIcon, PianoKeysIcon, PlantIcon,
  PresentationIcon, SparkleIcon, TableIcon, TextAaIcon, TranslateIcon,
} from '@phosphor-icons/react';

// First match wins. Admins can add any skill, so these look for a word inside
// the name, and anything unknown gets the sparkle.
const ICONS = [
  [/guitar/, GuitarIcon],
  [/keyboard|piano/, PianoKeysIcon],
  [/sing/, MicrophoneStageIcon],
  [/python/, FilePyIcon],
  [/web|program|coding/, BrowserIcon],
  [/excel|sheet/, TableIcon],
  [/photo/, CameraIcon],
  [/video|film/, FilmSlateIcon],
  [/graphic|design|paint/, PaletteIcon],
  [/draw|sketch/, PencilLineIcon],
  [/english/, ChatsCircleIcon],
  [/hindi/, TextAaIcon],
  [/french|language/, TranslateIcon],
  [/yoga/, PersonSimpleTaiChiIcon],
  [/danc/, DiscoBallIcon],
  [/bak|cake/, CakeIcon],
  [/cook/, CookingPotIcon],
  [/garden|plant/, PlantIcon],
  [/speaking/, PresentationIcon],
  [/market/, MegaphoneIcon],
];

export default function SkillIcon({ name, ...props }) {
  const Icon = ICONS.find(([pattern]) => pattern.test(name.toLowerCase()))?.[1] ?? SparkleIcon;
  return <Icon weight="duotone" aria-hidden="true" {...props} />;
}
