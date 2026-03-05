import datetime
import os

import paho.mqtt.publish as publish

from gen import note_pb2

class Keyboard:
    def __init__(self):
        self.relation = { i: False for i in range(21, 109) }

    def change(self, note_number: int, is_on: bool):
        self.relation[note_number] = is_on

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

    keyboard = Keyboard()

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

        keyboard.change(note_number, velocity != 0)
        print(keyboard)

        msg = note_pb2.NoteMessage(note=note_number, velocity=velocity, timestamp=datetime.datetime.now())
        publish.single(f"v1/devices/{device_id}", msg.SerializeToString(), hostname=mqtt_hostname)

if __name__ == "__main__":
    main()
