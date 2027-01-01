import test from "node:test";
import assert from "node:assert/strict";
import { RoomViewport } from "../apps/web/src/features/consultation/roomViewport.ts";

const view = { slice: 21, zoom: 1, pan_x: 0, pan_y: 0, layout: "triple", sequence: 0 };

test("member changes slice 22 to 23, another jumps to lesion, all participants converge", () => {
  const peers = [new RoomViewport(), new RoomViewport(), new RoomViewport()];
  peers.forEach(peer => peer.receive(view, 0));
  peers[0].submit("next", {slice: 22});
  peers.forEach(peer => assert.equal(peer.receive({...view, slice:22}, 1, "next").slice,22));
  peers[1].submit("jump", {slice: 32});
  peers.forEach(peer => assert.equal(peer.receive({...view, slice:32}, 2, "jump").slice,32));
  peers.forEach(peer => assert.equal(peer.receive(view, 0).slice,32));
});

test("rapid slider input survives delayed ack while another user zooms", () => {
  const room = new RoomViewport();
  room.receive(view, 0);
  room.submit("a", {slice:22});
  room.submit("b", {slice:23});
  assert.equal(room.receive({...view, slice:22}, 1, "a").slice, 23);
  const current = room.receive({...view, slice:22, zoom:2}, 2);
  assert.equal(current.slice, 23);
  assert.equal(current.zoom, 2);
  assert.deepEqual(room.receive({...current}, 3, "b"), current);
});

test("rejected and disconnected gestures restore last confirmed view", () => {
  const room = new RoomViewport();
  room.receive(view, 1);
  room.submit("x", {layout:"single",sequence:2});
  assert.deepEqual(room.reject("x"),view);
  room.submit("y", {slice:18});
  assert.deepEqual(room.disconnect(),view);
});

test("A drags 17 to 26, B misses broadcasts, both recover without a reload", () => {
  const a = new RoomViewport(), b = new RoomViewport();
  const initial = {...view, slice:16};
  for (const peer of [a,b]) peer.receive(initial, 0);
  const sent = [];
  const send = (patch,id) => {sent.push({patch,id});return true;};
  for (let slice=17; slice<=25; slice++) {
    a.stage({slice});
    a.flush(send);
  }
  assert.equal(sent.length,1);
  assert.equal(a.current().slice,25);
  assert.equal(b.current().slice,16);
  a.receive({...initial,...sent[0].patch},1,sent[0].id);
  a.flush(send);
  assert.equal(sent.length,2);
  assert.deepEqual(sent[1].patch,{slice:25});
  const saved = {...initial,...sent[1].patch};
  for (const peer of [a,b]) {
    assert.ok(peer.needsSync(2,peer.through));
    peer.receive(saved,2,peer.through);
    assert.equal(peer.current().slice+1,26);
    assert.equal(peer.needsSync(2,undefined),false);
  }
  b.stage({slice:31});
  b.flush(send);
  b.receive({...saved,slice:31},3,sent[2].id);
  assert.equal(a.receive({...saved,slice:31},3).slice+1,32);
});

test("stale sync cannot clear a newer drag, even when the ACK is missing", () => {
  const room = new RoomViewport();
  room.receive(view,1);
  room.stage({slice:25});
  room.flush(()=>true);
  const old = room.through;
  room.stage({slice:30});
  room.receive({...view,slice:25},2,old);
  room.flush(()=>true);
  assert.notEqual(room.through,old);
  assert.equal(room.needsSync(2,old),false);
  assert.equal(room.current().slice,30);
  room.receive({...view,slice:30},3,room.through);
  assert.equal(room.through,undefined);
  assert.equal(room.receive({...view,slice:18},4).slice,18);
});
