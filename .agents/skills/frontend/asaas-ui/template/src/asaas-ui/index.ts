/**
 * Asaas UI kit: Thmanyah type, brand tokens, liquid-glass components and the
 * assistant widget. Import the styles once (main.tsx): `import './asaas-ui/styles/index.css'`.
 */
export { Ambient } from './ui/Ambient';
export { Button } from './ui/Button';
export { ConfirmDialog } from './ui/ConfirmDialog';
export { EmptyState, ErrorState } from './ui/Feedback';
export {
  BoardSkeleton,
  Bone,
  CalendarSkeleton,
  CardsSkeleton,
  ChatSkeleton,
  PageSkeleton,
  Skeleton,
  StatsSkeleton,
  TableSkeleton,
} from './ui/Skeleton';
export { Field, FormError, MoneyInput, Select, TextArea, TextInput } from './ui/Field';
export { Card, Glass } from './ui/Glass';
export { ICON_NAMES, Icon, type IconName } from './ui/Icon';
export { AnimatedIcon } from './ui/AnimatedIcon';
export { Modal } from './ui/Modal';
export { MonthSwitcher } from './ui/MonthSwitcher';
export { PasswordInput, PasswordStrength } from './ui/PasswordInput';
export { Segmented } from './ui/Segmented';
export { SiteHeader, type SiteHeaderProps, TabBar } from './ui/SiteHeader';
export { ProgressBar, ProgressRing, Stat } from './ui/Stat';
export { Avatar, type ContributionStatus, STATUS_META, StatusPill } from './ui/Status';
export { ToastProvider, useToast } from './ui/Toast';
export { Stretch, Swash, swashIndex } from './ui/Typography';
// «أساس الفاخر» signature pieces; they need `import './asaas-ui/styles/luxe.css'` after index.css.
export { GoldShimmer, GoldThread, Seal, StarDivider, starPathD } from './ui/Signature';

export { cx } from './lib/cx';
export { type KitLang, type KitTextKey, kitLang, kitText, setKitText } from './lib/i18n';
export { strengthLabel, type StrengthLevel } from './lib/passwordStrength';
export * from './lib/format';
export { currentPeriod, periodBounds, shiftPeriod, today } from './lib/period';
export { useTheme } from './lib/useTheme';
export { useScrollLock } from './lib/useScrollLock';
export { playIcon, startIconPress } from './lib/iconPress';

export { AssistantFace, AssistantRobot, greeting } from './assistant/AssistantAvatar';
export type {
  AssistantAnswer,
  AssistantConfig,
  AssistantHistory,
  AssistantMessage,
  SavedChat,
  SavedMessage,
} from './assistant/AssistantPanel';
export { prepareImage, type PreparedImage } from './assistant/image';
export {
  type AssistantSource,
  type AssistantStreamEvent,
  type LiveReply,
  readAssistantStream,
  readStreamedAnswer,
} from './assistant/stream';
export { Markdown } from './assistant/Markdown';
export { AssistantWidget } from './assistant/AssistantWidget';
