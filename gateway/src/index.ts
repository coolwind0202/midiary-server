import mqtt from "mqtt";
import { env } from "node:process";

const mqttUrl = env.MQTT_URL ?? "mqtt://mosquitto";
const client = mqtt.connect(mqttUrl);

client.on("connect", () => {
    client.subscribe("presence", (err) => {
        if (!err) {
            client.publish("presence", "Hello mqtt");
        }
    });
});

client.on("message", (topic, message) => {
    // message is Buffer
    console.log(message.toString());
});