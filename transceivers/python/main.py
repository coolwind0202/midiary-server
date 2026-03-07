import datetime
import os

import paho.mqtt.publish as publish

from gen import note_pb2

from collections.abc import Callable
from dataclasses import dataclass

@dataclass
class Note:
    velocity: int
    started_at: datetime.datetime

class Keyboard:
    def __init__(self, on_note_finish: Callable[[int, int], None]):
        self.relation: dict[int, Note | None] = { i: None for i in range(21, 109) }
        self.on_note_finish = on_note_finish

    def change(self, note_number: int, velocity: int):
        is_already_on = self.relation[note_number] is not None
        is_changing_to_off = velocity == 0        

        started_now = not is_already_on and not is_changing_to_off
        finished_now = is_already_on and is_changing_to_off

        print(note_number, velocity, started_now, finished_now)

        if finished_now:
            self.on_note_finish(note_number, self.relation[note_number])
            self.relation[note_number] = None
        if started_now:
            self.relation[note_number] = Note(velocity, datetime.datetime.now(datetime.timezone.utc))
        
    def __str__(self):
        ret = ""
        for key in self.relation:            
            key_str = "!" if self.relation[key] == True else " "
            ret += key_str
        return ret

def main():
    midi_device = open("/dev/snd/midiC1D0", "rb")
    mqtt_hostname = os.getenv("MQTT_HOSTNAME", "localhost")
    device_id = "my-device"

    def on_note_finish(note_number: int, note: Note):
        msg = note_pb2.NoteMessage(
            note=note_number, 
            velocity=note.velocity, 
            started_at=note.started_at,
            ended_at=datetime.datetime.now(datetime.timezone.utc)
        )
        publish.single(f"v1/devices/{device_id}", msg.SerializeToString(), hostname=mqtt_hostname)

    keyboard = Keyboard(on_note_finish=on_note_finish)

    while True:
        status = int.from_bytes(midi_device.read(1), "big")
        STATUS_TIMING_CLOCK = 0xf8
        STATUS_ACTIVE_SENSING = 0xfe
        STATUS_CONTROL_CHANGE = 0xb0

        STATUS_NOTE_ON = 0x90    

        if status in [STATUS_TIMING_CLOCK, STATUS_ACTIVE_SENSING]:
            continue

        if status == STATUS_CONTROL_CHANGE:
            midi_device.read(2)
            continue

        if status != STATUS_NOTE_ON:
            print(f"Unknown status, {status:#04x}")
            continue

        note_number = int.from_bytes(midi_device.read(1), "big")
        velocity = int.from_bytes(midi_device.read(1), "big")

        keyboard.change(note_number, velocity)
       
if __name__ == "__main__":
    main()
