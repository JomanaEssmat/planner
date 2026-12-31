import { Platform, View, type ViewProps } from 'react-native';

import { useApp } from '@/state/app-data';

// Everything inside this reads in the direction of the chosen language:
// rows, icons and margins turn around by themselves for Arabic.
export function Direction({ style, ...rest }: ViewProps) {
  const { rtl } = useApp();
  const direction = rtl ? 'rtl' : 'ltr';
  // The browser preview also needs it as an attribute.
  const web = Platform.OS === 'web' ? { dir: direction } : {};
  return <View {...web} {...rest} style={[{ direction }, style]} />;
}
