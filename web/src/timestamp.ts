import type { Timestamp } from "@bufbuild/protobuf/wkt";

export function timestampToSecond(timestamp: Timestamp) {
  return Number(timestamp.seconds) + timestamp.nanos * 1e-9;
}

