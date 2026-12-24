import { useState } from 'react';
import { messageFor } from '@/lib/errors';
import { addStation } from '@/lib/sessions';
import { staffClient } from '@/lib/supabase';
import { Button, ErrorText, Field, RateField } from './ui';

type Props = { suggestedCode: string; onAdded: (code: string) => Promise<void>; onClose: () => void };

export function AddStation({ suggestedCode, onAdded, onClose }: Props) {
  const [code, setCode] = useState(suggestedCode);
  const [rate, setRate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      await addStation(staffClient, code, Number(rate));
      await onAdded(code.trim());
    } catch (e) {
      setError(messageFor(e));
      setBusy(false);
    }
  }

  return (
    <>
      <Field
        label="Station name"
        value={code}
        onChangeText={(text) => setCode(text.toUpperCase())}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={12}
      />
      <RateField value={rate} onChange={setRate} />
      <ErrorText>{error}</ErrorText>
      <Button title="Add station" onPress={add} busy={busy} disabled={!code.trim() || rate === ''} />
      <Button title="Cancel" variant="plain" onPress={onClose} disabled={busy} />
    </>
  );
}
