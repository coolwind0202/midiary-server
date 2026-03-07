import { useState } from "react";
import type { NoteMessage } from "./gen/note_pb";
import { findMatch } from "./phrase";
import type { Match, Phrase } from "./phrase";
import { produce } from "immer";
import { timestampToSecond } from "./timestamp";

export function useNotes(capacity: number, phrases: Phrase[]) {
  const [notes, setNotes] = useState<NoteMessage[]>([]);

  type phraseWithMatches = {
    phrase: Phrase,
    matches: Match[]
  };

  const [phrasesWithMatches, setPhrasesWithMatches] = useState<phraseWithMatches[]>(phrases.map(phrase => ({ phrase, matches: [] })));

  function addNote(note: NoteMessage) {
    const isPushable = notes.length < capacity;
    const slicedNotes = isPushable ? notes : notes.slice(1, capacity);
    const newNotes = [...slicedNotes, note].sort((a, b) => timestampToSecond(a.startedAt!) - timestampToSecond(b.startedAt!));
    setNotes(newNotes);

    setPhrasesWithMatches(produce(draft => {
      for (const phraseWithMatches of draft) {
        const matchResult = findMatch(newNotes, phraseWithMatches.phrase);
        if (matchResult !== null) phraseWithMatches.matches.push(matchResult);
      }
    }));
  }

  return {
    notes,
    phrasesWithMatches,
    addNote
  };
}