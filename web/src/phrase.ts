import { create } from "@bufbuild/protobuf";
import { NoteMessageSchema, type NoteMessage } from "./gen/note_pb";
import { timestampToSecond } from "./timestamp";

const dummyNotes = [
  create(NoteMessageSchema, {
    startedAt: { seconds: 0n, nanos: 0 },
    endedAt: { seconds: 0n, nanos: 1e8 },
    note: 60,
    velocity: 100,
  }),
  create(NoteMessageSchema, {
    startedAt: { seconds: 0n, nanos: 1e8 },
    endedAt: { seconds: 0n, nanos: 2 * 1e8 },
    note: 61,
    velocity: 100,
  }),
  create(NoteMessageSchema, {
    startedAt: { seconds: 0n, nanos: 2 * 1e8 },
    endedAt: { seconds: 0n, nanos: 3 * 1e8 },
    note: 62,
    velocity: 100,
  }),
];

export type Phrase = {
  name: string;
  id: number;
  notes: NoteMessage[];
}

export const dummyPhrases: Phrase[] = [
  {
    name: "my phrase",
    id: 0,
    notes: dummyNotes,
  }
]

function quantizeDt(dt: number) {
  return Math.round(dt * 10);
}

function distance(note1: NoteMessage, note2: NoteMessage) {
  if (!(note1.startedAt && note2.startedAt))
    throw new Error("Invalid note: startedAt is required");

  const start1 = timestampToSecond(note1.startedAt);
  const start2 = timestampToSecond(note2.startedAt);

  const dt = quantizeDt(Math.abs(start2 - start1));
  const dk = note2.note - note1.note;

  return `${dt}:${dk}`;
}

export type Match = NoteMessage[];

export function findMatch(notes: NoteMessage[], phrase: Phrase): Match | null {
  if (notes.length == 0) return null; 
  
  const noteOfDistance = new Map<string, NoteMessage>();
  
  // Skip latest note because the note is origin of matching algorithm.
  for (let i = notes.length - 2; i >= 0; i--) {
    const note = notes[i];
    noteOfDistance.set(distance(note, notes[notes.length - 1]), note);
  }

  // Result should be contain latest note.
  const result = [notes[notes.length - 1]];

  for (let i = phrase.notes.length - 2; i >= 0; i--) {
    const note = phrase.notes[i];
    const d = distance(note, phrase.notes[phrase.notes.length - 1]);
    const matchedNote = noteOfDistance.get(d);
    if (!matchedNote) {
      return null;
    }
    result.push(matchedNote);
  }
  return result;
}
    