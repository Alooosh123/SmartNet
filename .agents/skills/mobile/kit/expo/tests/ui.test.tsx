import { routerMock } from './mocks';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager, StyleSheet } from 'react-native';
import { Button, ErrorState, Field, Icon, IconButton, Screen, StatusPill, TAP, ThemeProvider, TopBar, setupLanguage } from '@/asaas-mobile';

const wrap = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

beforeEach(() => {
  setupLanguage({ languages: ['ar', 'en'] });
  Object.defineProperty(I18nManager, 'isRTL', { value: true, configurable: true });
});

test('a status is a colour, an icon and a word', async () => {
  await wrap(<StatusPill status="partial" />);
  expect(screen.getByText('جزئي')).toBeTruthy();
});

test('a busy button cannot be pressed twice', async () => {
  const press = jest.fn();
  await wrap(<Button label="تسجيل دفعة" busy onPress={press} />);
  const button = screen.getByRole('button', { name: 'تسجيل دفعة' });
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  expect(press).not.toHaveBeenCalled();
});

test('icon buttons are named and at least a finger wide', async () => {
  await wrap(<IconButton name="close" label="إغلاق" onPress={() => undefined} />);
  const style = StyleSheet.flatten(screen.getByRole('button', { name: 'إغلاق' }).props.style);
  expect(style.width).toBeGreaterThanOrEqual(TAP);
  expect(style.height).toBeGreaterThanOrEqual(48);
});

test('number fields turn Arabic-Indic digits into Latin ones', async () => {
  function Amount() {
    const [value, setValue] = useState('');
    return <Field label="المبلغ" keyboardType="number-pad" value={value} onChangeText={setValue} />;
  }
  await wrap(<Amount />);
  await fireEvent.changeText(screen.getByLabelText('المبلغ'), '١٥٠٠');
  expect(screen.getByLabelText('المبلغ').props.value).toBe('1500');
});

test('a password field can be shown and hidden', async () => {
  await wrap(<Field label="كلمة المرور" secureTextEntry value="secret" onChangeText={() => undefined} />);
  expect(screen.getByLabelText('كلمة المرور').props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'إظهار كلمة المرور' }));
  expect(screen.getByLabelText('كلمة المرور').props.secureTextEntry).toBe(false);
});

test('an error state shows the message and retries', async () => {
  const retry = jest.fn();
  await wrap(<ErrorState error={new Error('انقطع الاتصال')} onRetry={retry} />);
  expect(screen.getByText('انقطع الاتصال')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'إعادة المحاولة' }));
  expect(retry).toHaveBeenCalled();
});

test('the back chevron is drawn for Arabic and mirrors for English', async () => {
  const { toJSON, rerender } = await render(<Icon name="chevronRight" color="#000" />);
  expect(JSON.stringify(toJSON())).not.toContain('scaleX');
  Object.defineProperty(I18nManager, 'isRTL', { value: false, configurable: true });
  await rerender(<Icon name="chevronRight" color="#000" size={23} />);
  expect(JSON.stringify(toJSON())).toContain('scaleX');
});

test('the top bar goes back, with a spoken label', async () => {
  await wrap(
    <Screen>
      <TopBar title="الدفعات" />
    </Screen>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'رجوع' }));
  expect(routerMock.back).toHaveBeenCalled();
  expect(screen.getByRole('header', { name: 'الدفعات' })).toBeTruthy();
});
