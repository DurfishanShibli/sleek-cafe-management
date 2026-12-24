import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, display, radius, space } from '@/theme';
import { Icon, type IconName } from './icon';

/** Full-height page with a soft glow at the top. */
export function Screen({ centered, children }: { centered?: boolean; children: ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.glow} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="0%" rx="80%" ry="100%">
              <Stop offset="0" stopColor={colors.action} stopOpacity={0.2} />
              <Stop offset="1" stopColor={colors.action} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#glow)" />
        </Svg>
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, centered && styles.centered]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Title({ children, size = 44 }: { children: ReactNode; size?: number }) {
  return (
    <Text accessibilityRole="header" style={[display(size), styles.title]}>
      {children}
    </Text>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'plain';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function Button({ title, onPress, variant = 'primary', icon, busy, disabled, accessibilityLabel }: ButtonProps) {
  const inactive = busy || disabled;
  const color = labelColor[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        pressed && styles.pressed,
        inactive && styles.inactive,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Icon name={icon} color={color} size={20} />}
          <Text style={[styles.buttonText, { color }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; prefix?: string; suffix?: string };

export function Field({ label, prefix, suffix, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputBox, input.editable === false && styles.inactive]}>
        {prefix && <Text style={styles.affix}>{prefix}</Text>}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          selectionColor={colors.action}
          style={styles.input}
          {...input}
        />
        {suffix && <Text style={styles.affix}>{suffix}</Text>}
      </View>
    </View>
  );
}

/** Keeps only digits, because rates are whole rupees. */
export function RateField({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  return (
    <Field
      label="Rate"
      prefix="₹"
      suffix="per hour"
      value={value}
      onChangeText={(text) => onChange(text.replace(/\D/g, ''))}
      keyboardType="number-pad"
      maxLength={6}
      placeholder="0"
      editable={!disabled}
    />
  );
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {children}
    </Text>
  );
}

type DialogProps = { visible: boolean; title: string; onClose: () => void; children: ReactNode };

/** A sheet from the bottom on phones, a centred card on wider screens. */
export function Dialog({ visible, title, onClose, children }: DialogProps) {
  const wide = useWindowDimensions().width >= 600;
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, wide && styles.backdropWide]}
      >
        {/* Tapping outside closes the dialog. Every dialog also has its own button for this. */}
        <Pressable aria-hidden focusable={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.dialog, wide && styles.dialogWide]}>
          <ScrollView
            contentContainerStyle={[styles.dialogContent, { paddingBottom: space.lg + (wide ? 0 : insets.bottom) }]}
            keyboardShouldPersistTaps="handled"
          >
            <Title size={34}>{title}</Title>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const labelColor = {
  primary: colors.onAction,
  secondary: colors.text,
  danger: colors.danger,
  plain: colors.muted,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 340 },
  content: { flexGrow: 1, width: '100%', maxWidth: 1100, alignSelf: 'center', padding: space.md, gap: space.md },
  centered: { justifyContent: 'center', maxWidth: 460, padding: space.lg },
  title: { color: colors.text },
  button: {
    minHeight: 50,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.action },
  secondary: { backgroundColor: colors.raised },
  danger: { backgroundColor: colors.dangerPanel },
  plain: { backgroundColor: 'transparent' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  inactive: { opacity: 0.5 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  field: { gap: space.sm },
  label: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  input: { flex: 1, minWidth: 0, minHeight: 52, color: colors.text, fontSize: 18 },
  affix: { color: colors.muted, fontSize: 17 },
  error: { color: colors.danger, fontSize: 15, lineHeight: 21 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(4, 11, 19, 0.75)' },
  backdropWide: { justifyContent: 'center', alignItems: 'center', padding: space.lg },
  dialog: {
    maxHeight: '92%',
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    backgroundColor: colors.panel,
  },
  dialogWide: { width: '100%', maxWidth: 420, borderRadius: radius.md },
  dialogContent: { gap: space.md, padding: space.lg },
});
