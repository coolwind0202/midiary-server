import mqtt from "mqtt";
import { useEffect, useState } from "react";

import { NoteMessageSchema, type NoteMessage } from "./gen/note_pb";
import { fromBinary } from "@bufbuild/protobuf";
import type { Timestamp } from "@bufbuild/protobuf/wkt";

function generateKeyFromTimestamp(timestamp: Timestamp) {
  return `${timestamp.seconds}:${timestamp.nanos}`
}

function App() {
  const [notes, setNotes] = useState<NoteMessage[]>([]);
  
  useEffect(() => {
    const client = mqtt.connect("ws://localhost:8081/mqtt");
    
    client.on("connect", () => {
      console.log("connected");
      client.subscribe("#")
    });
    
    client.on("message", (topic, payload) => {
      const newNote = fromBinary(NoteMessageSchema, payload);
      setNotes((currentNotes) => [...currentNotes, newNote]);
    });
   
    return () => {
      client.removeAllListeners("connect");
      client.removeAllListeners("message");  
    }
  }, []);

  return (
    <div>
      <ul>
        {
          notes.map(note => 
            <li key={note.startedAt ? generateKeyFromTimestamp(note.startedAt) : self.crypto.randomUUID()}>
              {note.note} / {note.velocity}
            </li>
          )
        }
      </ul> 
    </div>
  )
}

export default App
