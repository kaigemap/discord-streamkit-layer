// 画面の部品。画面のコード（src/ui/ の parts/ 以外）は、ボタン・入力欄・シートなどをここからだけ作る（npm run check:parts が検査する）。
export { avatarButton } from './avatar-button';
export { button, buttonLink, type ButtonVariant } from './button';
export { chip, setChipPressed } from './chip';
export { colorField, colorSwatch } from './color-field';
export { dock, type DockItem, type DockPart } from './dock';
export { field, type FieldPart } from './field';
export { filePicker } from './file-input';
export { iconButton } from './icon-button';
export { menu, type MenuItem } from './menu';
export { playSwap, reduced, smooth } from './motion';
export { segmented, type SegmentedPart } from './segmented';
export { openSheet, type SheetHandle } from './sheet';
export { slider } from './slider';
export { switchRow } from './switch-row';
export { tabs, type TabsPart } from './tabs';
export { tiles } from './tiles';
export { dismissToast, showToast } from './toast';
