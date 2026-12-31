import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { writingDirection } from '@/logic/writing';
import { useApp } from '@/state/app-data';

// All text in the app goes through here, so the font and sizes stay the same everywhere.
const sizes = {
  title: { fontSize: 27, lineHeight: 36 },
  heading: { fontSize: 20, lineHeight: 28 },
  body: { fontSize: 16, lineHeight: 23 },
  small: { fontSize: 14, lineHeight: 20 },
  tiny: { fontSize: 11.5, lineHeight: 16 },
};

export const fonts = {
  regular: 'ReadexPro_400Regular',
  medium: 'ReadexPro_500Medium',
  bold: 'ReadexPro_600SemiBold',
};

type Props = TextProps & {
  size?: keyof typeof sizes;
  weight?: keyof typeof fonts;
  color?: string;
  center?: boolean;
  joined?: boolean; // for text made with joinParts: it follows the app's language
};

export function AppText({ size = 'body', weight = 'regular', color, center, joined, style, ...rest }: Props) {
  const { look, rtl } = useApp();
  const appDirection = rtl ? 'rtl' : 'ltr';
  const direction =
    joined || typeof rest.children !== 'string' ? appDirection : writingDirection(rest.children, appDirection);
  return (
    <Text
      {...rest}
      style={[
        sizes[size],
        { fontFamily: fonts[weight], color: color ?? look.ink, writingDirection: direction },
        // The iPhone lines text up by itself. The browser preview has to be told.
        Platform.OS === 'web' && { textAlign: rtl ? 'right' : 'left' },
        center && styles.center,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({ center: { textAlign: 'center' } });
