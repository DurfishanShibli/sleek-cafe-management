const messages: Record<string, string> = {
  STATION_OCCUPIED: 'This station is already in use. Pick another one or ask staff.',
  STATION_NOT_FOUND: "That code isn't one of our stations. Scan the QR code on the station.",
  ALREADY_PLAYING: 'You already have a session running on another station. End it first.',
  INVALID_NICKNAME: 'Use a nickname of 1 to 24 characters.',
  SESSION_NOT_FOUND: "That session can't be found. It may belong to someone else.",
  NOT_SIGNED_IN: 'Your sign-in has expired. Please try again.',
  'Invalid login credentials': "That email or password isn't right.",
};

export function messageFor(error: unknown) {
  const text = error instanceof Error ? error.message : String((error as any)?.message ?? '');
  if (messages[text]) return messages[text];
  if (/failed to fetch|network request failed|load failed|fetch failed/i.test(text)) {
    return "Can't reach the server. Check your connection and try again.";
  }
  return 'Something went wrong. Please try again.';
}
