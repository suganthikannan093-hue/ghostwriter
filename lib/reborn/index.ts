import type { RebornCore } from "./types";
import { properties as parse } from "./parse-cloud-code";
import { properties as pipes } from "./yahoo-pipes";
import { properties as pebble } from "./pebble-watchface";
import { properties as snake } from "./wap-snake";

/** Reference cores keyed by gallery id. Entries without a core are "contract only, not run". */
export const REBORN: Readonly<Record<string, RebornCore>> = {
  "parse-cloud-code": { id: "parse-cloud-code", properties: parse },
  "yahoo-pipes": { id: "yahoo-pipes", properties: pipes },
  "pebble-watchface": { id: "pebble-watchface", properties: pebble },
  "wap-snake": { id: "wap-snake", properties: snake },
};
