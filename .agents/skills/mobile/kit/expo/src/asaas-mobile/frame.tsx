import { useRouter } from 'expo-router';
import { Children, type ComponentProps, createContext, type ReactElement, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, type RefreshControl, ScrollView, type ScrollViewInstance, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, Row } from './controls';
import { kitText } from './i18n';
import { Icon } from './Icon';
import { RevealField, useKeyboard } from './keyboard';
import { native, Reveal } from './motion';
import { Muted, Title, Txt } from './Text';
import { MAX_WIDTH, radius, useTheme } from './theme';

/* ───────── Page frame ───────── */

/** The bar at the top of a pushed screen: back, title, and an optional action at the end. */
export function TopBar({ title, sub, back = true, right }: { title: string; sub?: string; back?: boolean; right?: ReactNode }) {
  const router = useRouter();
  return (
    <Row style={{ paddingVertical: 6, minHeight: 56 }}>
      {back ? (
        // chevronRight points back in Arabic and mirrors itself in English.
        <IconButton name="chevronRight" label={kitText('back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      ) : null}
      <View style={{ flex: 1 }}>
        <Title size={20}>{title}</Title>
        {sub ? <Muted size={12.5}>{sub}</Muted> : null}
      </View>
      {right}
    </Row>
  );
}

/**
 * A scrolling page inside the safe area. `footer` stays pinned at the bottom (a total and its button, a
 * message box) and rides above the keyboard; fields scroll themselves into view above it. `top` stays
 * pinned above the scrolling page (an offline banner). `tabs`: a tab bar below already clears the
 * home indicator. Sections rise into place one after another unless `reveal` is false.
 */
export function Screen({
  children,
  footer,
  top,
  refresh,
  tabs = false,
  reveal = true,
}: {
  children: ReactNode;
  footer?: ReactNode;
  top?: ReactNode;
  /** A <RefreshControl> for pull-to-refresh. */
  refresh?: ReactElement<ComponentProps<typeof RefreshControl>>;
  tabs?: boolean;
  reveal?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  const scroller = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const keyboardNow = useRef(keyboard);
  useEffect(() => {
    keyboardNow.current = keyboard;
  }, [keyboard]);
  // Room kept under a focused field: the pinned footer, or else the button that usually follows the field.
  const footerRoom = footer ? 92 : 84;

  const revealField = useCallback(() => {
    setTimeout(() => {
      const { height, top: keyboardTop } = keyboardNow.current;
      const focused = TextInput.State?.currentlyFocusedInput?.() as unknown as {
        measureInWindow?: (done: (x: number, y: number, w: number, h: number) => void) => void;
      } | null;
      if (!height || !focused?.measureInWindow) return;
      focused.measureInWindow((_x, y, _w, h) => {
        const limit = keyboardTop - 20 - footerRoom;
        if (y + h > limit) scroller.current?.scrollTo({ y: offset.current + (y + h - limit), animated: true });
      });
    }, 80);
  }, [footerRoom]);
  useEffect(() => {
    if (keyboard.height) revealField();
  }, [keyboard.height, revealField]);

  const homeIndicator = tabs ? 0 : insets.bottom;
  const bottomRoom = (footer ? 110 : 24) + homeIndicator;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <RevealField.Provider value={revealField}>
        {top ? <View style={{ paddingHorizontal: 16, paddingTop: 8, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', zIndex: 2 }}>{top}</View> : null}
        <ScrollView
          ref={scroller}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          refreshControl={refresh}
          scrollEventThrottle={32}
          onScroll={(e) => (offset.current = e.nativeEvent.contentOffset.y)}
          contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: bottomRoom + keyboard.height, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}
        >
          {reveal ? Children.map(children, (child, i) => (child ? <Reveal delay={Math.min(i, 8) * 60}>{child}</Reveal> : child)) : children}
        </ScrollView>
        {footer ? (
          <View
            style={{
              position: 'absolute',
              start: 0,
              end: 0,
              bottom: 0,
              paddingHorizontal: 12,
              paddingBottom: keyboard.height ? keyboard.height + 10 : homeIndicator + 10,
              alignItems: 'center',
            }}
          >
            <View style={{ width: '100%', maxWidth: MAX_WIDTH }}>{footer}</View>
          </View>
        ) : null}
      </RevealField.Provider>
    </SafeAreaView>
  );
}

/* ───────── Bottom sheet ───────── */

/** A sheet that slides up over the page, with a title, a close button and its own scrolling body. */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={kitText('close')} style={{ flex: 1, backgroundColor: t.overlay }} onPress={onClose} />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: t.bg,
            borderTopStartRadius: radius.xl,
            borderTopEndRadius: radius.xl,
            padding: 18,
            paddingBottom: (keyboard.height || insets.bottom) + 18,
            gap: 14,
            maxHeight: '88%',
          }}
        >
          <Row>
            <Title size={19} style={{ flex: 1 }}>
              {title}
            </Title>
            <IconButton name="close" label={kitText('close')} onPress={onClose} />
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/* ───────── Toast ───────── */

type Toast = { text: string; tone: 'ok' | 'error' };
const ToastContext = createContext<(text: string, tone?: Toast['tone']) => void>(() => undefined);
/** `const toast = useToast(); toast('تم الحفظ'); toast(error.message, 'error');` */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<Toast | null>(null);
  const [fade] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (text: string, tone: Toast['tone'] = 'ok') => {
      setToast({ text, tone });
      if (timer.current) clearTimeout(timer.current);
      Animated.spring(fade, { toValue: 1, damping: 15, stiffness: 180, useNativeDriver: native }).start();
      timer.current = setTimeout(
        () => Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: native }).start(() => setToast(null)),
        tone === 'error' ? 4000 : 2600,
      );
    },
    [fade],
  );
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          style={{
            position: 'absolute',
            top: insets.top + 10,
            start: 16,
            end: 16,
            alignItems: 'center',
            opacity: fade,
            transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
          }}
        >
          <Row style={{ backgroundColor: toast.tone === 'error' ? t.unpaid : t.ink, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.pill, maxWidth: 520 }}>
            <Icon name={toast.tone === 'error' ? 'alert' : 'check'} size={18} color="#ffffff" />
            <Txt weight="medium" color="#ffffff" size={13.5} style={{ flexShrink: 1 }}>
              {toast.text}
            </Txt>
          </Row>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}
