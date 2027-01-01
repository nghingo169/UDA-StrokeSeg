import test from "node:test";
import assert from "node:assert/strict";
import { applyMaskDelta, collectMaskChanges, RoomMask } from "../apps/web/src/features/viewer/roomMask.ts";

function peer() {
  const data = new Uint8Array(12);
  const manager = {
    getAtIndex: (index) => data[index],
    setAtIndex: (index, value) => { data[index] = value; },
  };
  const before = data.slice();
  const room = new RoomMask();
  const apply = (delta) => applyMaskDelta(manager, delta, 4, 3, before);
  return { data, before, room, apply };
}

test("three participants see incremental brush and erase changes without echo", () => {
  const [a, b, c] = [peer(), peer(), peer()];
  let revision = 0;
  const send = (delta) => {
    revision++;
    for (const p of [a,b,c]) p.room.receive(revision, delta, p.apply);
  };
  a.data[1] = 1;
  b.data[5] = 1;
  collectMaskChanges(a.before, a.data, send);
  assert.equal(c.data[1], 1);
  collectMaskChanges(b.before, b.data, send);
  a.data[2] = 1;
  collectMaskChanges(a.before, a.data, send);
  b.data[1] = 0;
  collectMaskChanges(b.before, b.data, send);
  for (const p of [a,b,c]) {
    collectMaskChanges(p.before, p.data, assert.fail);
    assert.deepEqual([...p.data], [0,0,1,0,0,1,0,0,0,0,0,0]);
  }
  assert.equal(revision, 4);
});

test("late join, stale snapshots, skipped revisions and out-of-order edits", () => {
  const { room, apply, data } = peer();
  room.receive(2, { indices: [2], value: 0 }, assert.fail);
  room.snapshot(1, { 2: 1, 3: 1 }, apply);
  room.snapshot(1, { 2: 1 }, assert.fail);
  assert.equal(data[2], 0);
  assert.deepEqual(room.initial(), [{index: 2, value: 0}, {index: 3, value: 1}]);
  room.receive(5, { indices: [8], value: 1 }, assert.fail);
  room.snapshot(4, { 2: 0, 3: 0, 5: 1 }, apply);
  assert.deepEqual([...data], [0,0,0,0,0,1,0,0,1,0,0,0]);
});

test("only invalidate changed slices and reject invalid locations", () => {
  const { apply } = peer();
  assert.deepEqual(apply({ indices: [-1,0,1,9,12,2.5], value: 1 }), [0,2]);
  assert.deepEqual(apply({ indices: [0,9], value: 1 }), []);
});

import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

test("room WebSocket authenticates again after disconnect, ignores stale messages and stops on leave", () => {
  const source = readFileSync(new URL("../apps/web/src/services/websocketService.ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source.replaceAll("import.meta.env", "({})"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const sockets = [];
  const timers = new Map();
  class Socket extends EventTarget {
    static OPEN = 1;
    sent = [];
    constructor(url) { super(); this.url = url; sockets.push(this); }
    send(value) { this.sent.push(JSON.parse(value)); }
    open() { this.readyState = 1; this.dispatchEvent(new Event("open")); }
    close() { this.readyState = 3; this.dispatchEvent(new Event("close")); }
    receive(event, payload) {
      this.dispatchEvent(new MessageEvent("message", {data: JSON.stringify({event, payload})}));
    }
  }
  const exports = {};
  vm.runInNewContext(js, {
    exports, URL, WebSocket: Socket, require: () => ({getAccessToken: () => "test"}),
    window: {location: {origin: "http://localhost"}, setTimeout: (fn) => timers.set(1,fn) && 1,
      clearTimeout: (id) => timers.delete(id)}
  });
  const events = [];
  const room = exports.connectConsultationRoom("abc", (event) => events.push(event));
  sockets[0].open();
  sockets[0].receive("session.snapshot", {});
  assert.ok(room.send("canvas.cursor", {slice: 12, world: [1,2,3], sequence: 2}));
  assert.deepEqual(sockets[0].sent[1].payload.world, [1,2,3]);
  sockets[0].close();
  assert.equal(room.send("canvas.mask_stroke"), false);
  timers.get(1)();
  sockets[1].open();
  assert.equal(sockets[1].sent[0].token, "test");
  sockets[0].receive("canvas.cursor", {});
  sockets[1].receive("session.snapshot", {});
  sockets[1].receive("canvas.mask_stroke", {});
  room.close();
  assert.deepEqual(events, ["session.snapshot","connection.lost","session.snapshot","canvas.mask_stroke"]);
  assert.equal(timers.size, 0);
});
