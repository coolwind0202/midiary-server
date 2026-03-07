import mqtt from "mqtt";
import { useEffect, useState } from "react";

import { NoteMessageSchema, type NoteMessage } from "./gen/note_pb";
import { fromBinary } from "@bufbuild/protobuf";
import type { Timestamp } from "@bufbuild/protobuf/wkt";
import { Layer, Rect, Stage } from "react-konva";

function generateKeyFromTimestamp(timestamp: Timestamp) {
  return `${timestamp.seconds}:${timestamp.nanos}`
}

const firstTime = Date.now();

function timestampToSecond(timestamp: Timestamp) {
  return Number(timestamp.seconds) + timestamp.nanos * 1e-9;
}

const NOTES_MAX_LENGTH = 200;

function App() {
  const [notes, setNotes] = useState<NoteMessage[]>([]);
  const [scale, setScale] = useState<number>(5);
  const [baseX, setBaseX] = useState(firstTime / 1000);
  const [userOffsetX, setUserOffsetX] = useState(0);
  const [xIsControlled, setXIsControlled] = useState(false);

  useEffect(() => {
    const client = mqtt.connect("ws://localhost:8081/mqtt");

    client.on("connect", () => {
      console.log("connected");
      client.subscribe("#")
    });

    client.on("message", (_, payload) => {
      const newNote = fromBinary(NoteMessageSchema, payload);
      if (!(newNote.startedAt && newNote.endedAt)) return;

      setNotes((currentNotes) => {
        if (currentNotes.length < NOTES_MAX_LENGTH) return [...currentNotes, newNote];

        return [...currentNotes.slice(1, NOTES_MAX_LENGTH), newNote];
      });
    });

    return () => {
      client.removeAllListeners("connect");
      client.removeAllListeners("message");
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
        <Layer scaleX={Math.exp(scale)} offsetX={baseX + userOffsetX}>
          {notes.map(note => {
            if (!(note.startedAt && note.endedAt)) return null;

            return (
              <Rect
                key={generateKeyFromTimestamp(note.startedAt)}
                x={timestampToSecond(note.startedAt)}
                width={timestampToSecond(note.endedAt) - timestampToSecond(note.startedAt)}
                y={note.note * 5}
                height={5}
                fill={`rgb(${note.velocity},0,0)`}
              />
            )
          }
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
