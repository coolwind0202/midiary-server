import mqtt from "mqtt";
import { useEffect, useRef, useState } from "react";

import { NoteMessageSchema } from "./gen/note_pb";
import { fromBinary } from "@bufbuild/protobuf";
import type { Timestamp } from "@bufbuild/protobuf/wkt";
import { Layer, Line, Rect, Stage, Text } from "react-konva";
import { timestampToSecond } from "./timestamp";
import { dummyPhrases } from "./phrase";
import { useNotes } from "./useNotes";

function generateKeyFromTimestamp(timestamp: Timestamp) {
  return `${timestamp.seconds}:${timestamp.nanos}`
}

const firstTime = Date.now();

const NOTES_MAX_LENGTH = 30;

function App() {
  const { notes, phrasesWithMatches, addNote } = useNotes(NOTES_MAX_LENGTH, dummyPhrases);
  const [scale, setScale] = useState<number>(5);
  const [baseX, setBaseX] = useState(firstTime / 1000);
  const [userOffsetX, setUserOffsetX] = useState(0);
  const [xIsControlled, setXIsControlled] = useState(false);

  // addNote の最新の実体を参照できるようにしつつ、client.on("message", ...) が普段は呼び出されないようにするための Ref
  const addNoteRef = useRef(addNote);
  useEffect(() => {
    addNoteRef.current = addNote;
  }, [addNote]);

  useEffect(() => {
    const client = mqtt.connect("ws://localhost:8081/mqtt");

    function handleConnect() {
      console.log("connected");
      client.subscribe("#");
    }
    
    function handleMessage(_: string, payload: Buffer<ArrayBufferLike>) {
      const newNote = fromBinary(NoteMessageSchema, payload);
      if (!(newNote.startedAt && newNote.endedAt)) return;
      addNoteRef.current(newNote);
    }

    client.on("connect", handleConnect);
    client.on("message", handleMessage);

    return () => {
      client.off("connect", handleConnect);
      client.off("message", handleMessage)
    }
  }, []);

  useEffect(() => {
    const intervalID = setInterval(() => {  
      if (xIsControlled) {
        setBaseX(Date.now() / 1000);
      }
    }, 10);

    return () => {
      clearInterval(intervalID);
    }
  }, [xIsControlled]);

  return (
    <div>
      <Stage width={window.innerWidth} height={window.innerHeight}> 
        <Layer scaleX={Math.exp(scale)} offsetX={baseX + userOffsetX}  >
          {notes.map(note => {
            if (!(note.startedAt && note.endedAt)) return null;

            return (
              <Rect
                key={"note-" + generateKeyFromTimestamp(note.startedAt)}
                x={timestampToSecond(note.startedAt)}
                width={timestampToSecond(note.endedAt) - timestampToSecond(note.startedAt)}
                y={note.note * 5}
                height={5}
                fill={`rgb(${note.velocity},0,0)`}
              />
            )
          })}
        </Layer>
        <Layer>
          {phrasesWithMatches.flatMap(phraseWithMatches => 
            phraseWithMatches.matches.map(match =>
              <Text
                key={"phrase-" + generateKeyFromTimestamp(match[0].startedAt!) + phraseWithMatches.phrase.id}
                x={(timestampToSecond(match[0].startedAt!) - (baseX + userOffsetX)) * Math.exp(scale)}
                y={5}
                fontSize={15}
                fontFamily="Calibri"
                fill="green"
                text={phraseWithMatches.phrase.name}
              />
            ) 
          )}
        </Layer>
      </Stage>
      <input type="range" min={-100} max={100} value={scale} onChange={e => setScale(e.currentTarget.valueAsNumber)} />
      <input type="number" value={userOffsetX} onChange={e => {setUserOffsetX(e.currentTarget.valueAsNumber); setXIsControlled(false);}} />
      <input type="button" onClick={_ => {setUserOffsetX(-5); setXIsControlled(true);}} value="現在時刻へ" />
    </div>
  )
}

export default App
