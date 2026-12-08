import { createContext, useContext, useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * The open keyboard: its height and where its top edge sits on the screen (0 when closed).
 *
 * Android draws apps edge to edge, so the window no longer shrinks when the keyboard opens and
 * KeyboardAvoidingView does nothing there. Screens pad their content by this height instead and scroll
 * the focused field above `top`.
 */
export function useKeyboard() {
  const [state, setState] = useState({ height: 0, top: 0 });
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) =>
      setState({ height: e.endCoordinates.height, top: e.endCoordinates.screenY }),
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setState({ height: 0, top: 0 }));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return state;
}

/** Set by Screen: brings the focused field above the keyboard. Field calls it on focus. */
export const RevealField = createContext<() => void>(() => undefined);
export const useRevealField = () => useContext(RevealField);
