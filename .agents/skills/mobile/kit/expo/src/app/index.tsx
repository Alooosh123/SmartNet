import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  Card,
  defineWords,
  EmptyState,
  ErrorState,
  Field,
  formatDay,
  formatMoney,
  formatSigned,
  formatTime,
  getLanguage,
  IconTile,
  type Language,
  ListSkeleton,
  Muted,
  Notice,
  Paragraph,
  Row,
  Screen,
  Segmented,
  setLanguage,
  Sheet,
  StatusPill,
  Title,
  TopBar,
  Txt,
  useScheme,
  useTheme,
  useToast,
} from '@/asaas-mobile';

/** The kit's demo: every piece once, in both languages and both themes. Not part of the kit itself. */
const t = defineWords({
  ar: {
    title: 'صندوق أساس',
    sub: 'عرض مكونات الواجهة',
    balance: 'الرصيد الحالي',
    collected: 'محصّل هذا الشهر',
    amount: 'المبلغ',
    amountHint: 'بالريال اليمني',
    password: 'كلمة المرور',
    tooShort: 'ثمانية أحرف على الأقل',
    save: 'تسجيل دفعة',
    later: 'لاحقاً',
    sheet: 'تفاصيل الدفعة',
    open: 'فتح التفاصيل',
    icons: 'كل الأيقونات',
    saved: 'تم تسجيل الدفعة',
    emptyTitle: 'لا توجد دفعات بعد',
    emptyBody: 'سجّل أول دفعة لتظهر هنا مع حالتها.',
    notice: 'يُغلق الصندوق يوم الخميس الساعة 4 م',
    language: 'اللغة',
    theme: 'المظهر',
    light: 'فاتح',
    dark: 'داكن',
    long: 'الكتابة الطويلة بخط ثمانية سريف تكست، مريحة للقراءة في الشرح وأوصاف الحالات الفارغة.',
  },
  en: {
    title: 'Asaas Fund',
    sub: 'Interface components',
    balance: 'Current balance',
    collected: 'Collected this month',
    amount: 'Amount',
    amountHint: 'In Yemeni rials',
    password: 'Password',
    tooShort: 'At least eight characters',
    save: 'Record payment',
    later: 'Later',
    sheet: 'Payment details',
    open: 'Open details',
    icons: 'All icons',
    saved: 'Payment recorded',
    emptyTitle: 'No payments yet',
    emptyBody: 'Record the first payment and it appears here with its status.',
    notice: 'The fund closes on Thursday at 4 PM',
    language: 'Language',
    theme: 'Appearance',
    light: 'Light',
    dark: 'Dark',
    long: 'Long text in Thmanyah Serif Text, easy to read in explanations and empty states.',
  },
});

export default function Demo() {
  const theme = useTheme();
  const { scheme, setScheme } = useScheme();
  const toast = useToast();
  const [amount, setAmount] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const now = '2026-12-07T12:05:00Z';

  const save = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      toast(t('saved'));
    }, 900);
  };

  return (
    <Screen footer={<Button label={t('save')} icon="check" busy={busy} onPress={save} />}>
      <TopBar title={t('title')} sub={t('sub')} back={false} />
      <Card strong>
        <Muted>{t('balance')}</Muted>
        <Txt weight="bold" size={30}>
          {formatMoney(1250000)}
        </Txt>
        <Row>
          <Txt color={theme.paid}>{formatSigned(45000, 'in')}</Txt>
          <Txt color={theme.unpaid}>{formatSigned(12500, 'out')}</Txt>
          <Muted>
            {formatDay(now)} · {formatTime(now)}
          </Muted>
        </Row>
        <Row>
          <StatusPill status="paid" />
          <StatusPill status="partial" />
          <StatusPill status="unpaid" />
        </Row>
      </Card>
      <Row gap={12}>
        <IconTile name="wallet" color={theme.accent} background={theme.card} delay={200} idle every={5200} />
        <IconTile name="bell" color={theme.accent} background={theme.card} delay={290} idle every={6100} />
        <IconTile name="send" color={theme.accent} background={theme.card} delay={380} idle every={7000} />
        <IconTile name="sun" color={theme.accent} background={theme.card} delay={470} idle every={7900} />
      </Row>
      <Card>
        <Segmented<Language>
          label={t('language')}
          value={getLanguage()}
          options={[
            { value: 'ar', label: 'العربية' },
            { value: 'en', label: 'English' },
          ]}
          onChange={(next) => void setLanguage(next)}
        />
        <Segmented
          label={t('theme')}
          value={scheme}
          options={[
            { value: 'light', label: t('light') },
            { value: 'dark', label: t('dark') },
          ]}
          onChange={setScheme}
        />
      </Card>
      <Card>
        <Field label={t('amount')} hint={t('amountHint')} keyboardType="number-pad" value={amount} onChangeText={setAmount} />
        <Field
          label={t('password')}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          error={password && password.length < 8 ? t('tooShort') : null}
        />
        <Row>
          <View style={{ flex: 1 }}>
            <Button label={t('open')} variant="soft" small onPress={() => setSheet(true)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label={t('icons')} variant="ghost" small icon="grid" onPress={() => router.push('/icons')} />
          </View>
        </Row>
      </Card>
      <Notice tone="warn">{t('notice')}</Notice>
      <Paragraph>{t('long')}</Paragraph>
      <Title size={18}>{t('sub')}</Title>
      <ListSkeleton rows={2} />
      <EmptyState icon="receipt" title={t('emptyTitle')} body={t('emptyBody')} action={<Button label={t('save')} small variant="ink" onPress={save} />} />
      <ErrorState error={new Error('')} onRetry={() => toast(t('later'), 'error')} />
      <Sheet visible={sheet} onClose={() => setSheet(false)} title={t('sheet')}>
        <Txt weight="bold" size={22}>
          {formatMoney(-3500)}
        </Txt>
        <Paragraph>{t('long')}</Paragraph>
      </Sheet>
    </Screen>
  );
}
