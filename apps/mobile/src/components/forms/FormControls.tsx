import { Text, TextInput, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

/** Field-level error, announced when it appears and tied to its field by name. */
export function FieldError({ message }: { message?: string }) {
  return message ? <Text accessibilityRole="alert" className="text-sm font-semibold text-danger">{message}</Text> : null;
}

type TextFieldProps = {
  label: string;
  hint?: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  keyboardType?: 'default' | 'email-address' | 'url';
  autoCapitalize?: 'none' | 'sentences' | 'words';
};

/** Labelled input; hints sit in the visible label rather than in a placeholder. */
export function TextField({ label, hint, value, onChangeText, error, keyboardType = 'default', autoCapitalize = 'sentences' }: TextFieldProps) {
  return (
    <View className="gap-2">
      <Text className="font-semibold text-foreground">{label}{hint ? <Text className="font-normal text-subtle"> ({hint})</Text> : null}</Text>
      <TextInput
        accessibilityLabel={label}
        aria-invalid={Boolean(error)}
        className={`min-h-11 rounded-2xl border bg-surface px-4 py-4 text-foreground ${error ? 'border-danger' : 'border-control-border'}`}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={keyboardType === 'default'}
        value={value}
        onChangeText={onChangeText}
      />
      <FieldError message={error} />
    </View>
  );
}

type Option = { value: string; label: string };

/** Accessible multi-select chips (checkbox semantics, checkmarks, 44px targets). */
export function ChipMultiSelect({ label, options, selected, onChange, error }: { label: string; options: Option[]; selected: string[]; onChange: (next: string[]) => void; error?: string }) {
  return (
    <View className="gap-2">
      <Text className="font-semibold text-foreground">{label}</Text>
      <View role="group" aria-label={label} className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = selected.includes(option.value);
          return (
            <Pressable
              key={option.value}
              role="checkbox"
              aria-checked={isSelected}
              accessibilityLabel={option.label}
              className={`min-h-11 justify-center rounded-full border px-4 py-2 ${isSelected ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`}
              onPress={() => onChange(isSelected ? selected.filter((value) => value !== option.value) : [...selected, option.value])}
            >
              <Text className={`text-sm font-semibold ${isSelected ? 'text-primary-foreground' : 'text-foreground'}`}>{isSelected ? '✓ ' : ''}{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError message={error} />
    </View>
  );
}

/** Single choice with radio semantics. */
export function RadioChoice<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (next: T) => void }) {
  return (
    <View className="gap-2">
      <Text className="font-semibold text-foreground">{label}</Text>
      <View role="radiogroup" aria-label={label} className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <Pressable key={option.value} role="radio" aria-checked={isSelected} accessibilityLabel={option.label} className={`min-h-11 justify-center rounded-full border px-4 py-2 ${isSelected ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`} onPress={() => onChange(option.value)}>
              <Text className={`text-sm font-semibold ${isSelected ? 'text-primary-foreground' : 'text-foreground'}`}>{isSelected ? '◉ ' : '○ '}{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Up to `max` link inputs, with "Add another link". */
export function LinksField({ label, links, onChange, error, max = 5 }: { label: string; links: string[]; onChange: (next: string[]) => void; error?: string; max?: number }) {
  const rows = links.length ? links : [''];
  return (
    <View className="gap-2">
      <Text className="font-semibold text-foreground">{label}</Text>
      {rows.map((link, index) => (
        <TextInput
          key={index}
          accessibilityLabel={`${label}, link ${index + 1}`}
          aria-invalid={Boolean(error)}
          className={`min-h-11 rounded-2xl border bg-surface px-4 py-4 text-foreground ${error ? 'border-danger' : 'border-control-border'}`}
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          value={link}
          onChangeText={(value) => onChange(rows.map((item, i) => (i === index ? value : item)))}
        />
      ))}
      {rows.length < max ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Add another link to ${label}`} className="min-h-11 justify-center self-start px-1" onPress={() => onChange([...rows, ''])}>
          <Text className="text-sm font-semibold text-foreground">+ Add another link</Text>
        </Pressable>
      ) : null}
      <FieldError message={error} />
    </View>
  );
}
