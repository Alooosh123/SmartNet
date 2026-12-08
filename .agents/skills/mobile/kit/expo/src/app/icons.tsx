import { View } from 'react-native';
import { AnimatedIcon, ICON_NAMES, Muted, Screen, TopBar, useTheme } from '@/asaas-mobile';

/** Every icon of the kit with its name, to check the port from the web kit by eye. */
export default function Icons() {
  const t = useTheme();
  return (
    <Screen reveal={false}>
      <TopBar title="Icons" sub={`${ICON_NAMES.length}`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {ICON_NAMES.map((name, i) => (
          <View key={name} style={{ width: 76, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 14, backgroundColor: t.card }}>
            <AnimatedIcon name={name} size={26} color={t.text} delay={(i % 24) * 40} />
            <Muted size={10}>{name}</Muted>
          </View>
        ))}
      </View>
    </Screen>
  );
}
