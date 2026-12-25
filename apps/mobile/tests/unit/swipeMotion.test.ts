import { describe, expect, it } from "bun:test";
import { advanceAnimations } from "../helpers/nativeModuleMocks";

const WIDTH = 360;
const HEIGHT = 80;

async function setUp({ reducedMotion = false, closed = false } = {}) {
  const { Animated } = await import("react-native");
  const { createTransition } = await import("../../src/utils/transition");
  const { createSwipeMotion } = await import("../../src/utils/swipeMotion");
  const slide = createTransition(new Animated.Value(0), 0, true);
  const space = createTransition(new Animated.Value(closed ? 0 : 1), closed ? 0 : 1, false);
  const requests: Array<PromiseWithResolvers<boolean>> = [];
  const state = {
    armed: false,
    fold: null as number | null,
    reducedMotion,
    rowClosed: false,
    saves: 0,
  };
  const motion = createSwipeMotion({
    slide,
    space,
    width: () => WIDTH,
    reducedMotion: () => state.reducedMotion,
    onTend: async (rowClosed) => {
      const request = Promise.withResolvers<boolean>();
      requests.push(request);
      const saved = await request.promise;
      if (saved) {
        await rowClosed;
        state.rowClosed = true;
      }
      return saved;
    },
    onArmed: (armed) => {
      state.armed = armed;
    },
    onFold: (height) => {
      state.fold = height;
    },
    onSaved: () => {
      state.saves += 1;
    },
  });
  motion.measure(HEIGHT);

  function swipe(dx: number) {
    motion.grab();
    motion.drag(dx);
    motion.release(dx);
  }

  return { motion, requests, slide, space, state, swipe };
}

describe("swipe motion", () => {
  it("follows the finger and arms at the threshold", async () => {
    const { motion, slide, state } = await setUp();
    motion.grab();

    motion.drag(40);
    expect(slide.current()).toBe(40);
    expect(state.armed).toBe(false);

    motion.drag(-120);
    expect(slide.current()).toBe(-120);
    expect(state.armed).toBe(true);
  });

  it("settles back over 180ms without sending when let go early", async () => {
    const { requests, slide, swipe } = await setUp();
    swipe(60);

    await advanceAnimations(90);
    expect(slide.current()).toBe(30);
    await advanceAnimations(90);

    expect(slide.current()).toBe(0);
    expect(requests).toHaveLength(0);
  });

  it("sends once at commitment, before the card has moved away", async () => {
    const { motion, requests, slide, swipe } = await setUp();
    swipe(120);

    expect(requests).toHaveLength(1);
    expect(slide.current()).toBe(120);
    expect(motion.canGrab()).toBe(false);

    void motion.tend();
    await advanceAnimations(240);
    void motion.tend();
    expect(requests).toHaveLength(1);
  });

  it("slides out for 240ms, then closes its space for 180ms", async () => {
    const { slide, space, state, swipe } = await setUp();
    swipe(-120);

    await advanceAnimations(239);
    expect(state.fold).toBeNull();
    await advanceAnimations(1);
    expect(slide.current()).toBe(-WIDTH);
    expect(state.fold).toBe(HEIGHT);
    expect(space.current()).toBe(1);

    await advanceAnimations(180);
    expect(space.current()).toBe(0);
  });

  it("holds the list until the row has closed, however fast the save is", async () => {
    const { requests, state, swipe } = await setUp();
    swipe(120);
    requests[0].resolve(true);

    await advanceAnimations(240);
    expect(state.rowClosed).toBe(false);
    await advanceAnimations(180);

    expect(state.rowClosed).toBe(true);
    expect(state.saves).toBe(1);
  });

  it("tends the same way from a tap as from a swipe", async () => {
    const { motion, requests, slide, space, state } = await setUp();
    void motion.tend();
    expect(requests).toHaveLength(1);
    expect(state.armed).toBe(true);
    requests[0].resolve(true);

    await advanceAnimations(240);
    await advanceAnimations(180);

    expect(slide.current()).toBe(WIDTH);
    expect(space.current()).toBe(0);
    expect(state.saves).toBe(1);
  });

  it("turns back mid-slide when the save fails", async () => {
    const { motion, requests, slide, space, state, swipe } = await setUp();
    swipe(120);
    await advanceAnimations(120);
    expect(slide.current()).toBe(240);

    requests[0].resolve(false);
    await advanceAnimations(0);
    expect(slide.current()).toBe(240);
    expect(motion.canGrab()).toBe(true);

    await advanceAnimations(240);
    expect(slide.current()).toBe(0);
    expect(space.current()).toBe(1);
    expect(state).toMatchObject({ armed: false, fold: null, saves: 0 });
  });

  it("reopens a closed row when the save fails late, then sends again", async () => {
    const { requests, slide, space, state, swipe } = await setUp();
    swipe(120);
    await advanceAnimations(240);
    await advanceAnimations(180);
    expect(space.current()).toBe(0);

    requests[0].resolve(false);
    await advanceAnimations(0);
    await advanceAnimations(240);
    expect(slide.current()).toBe(0);
    expect(space.current()).toBe(1);
    expect(state.fold).toBeNull();

    swipe(120);
    expect(requests).toHaveLength(2);
  });

  it("reopens a row whose save fails on the first frame of closing", async () => {
    const { requests, space, state, swipe } = await setUp();
    swipe(120);
    await advanceAnimations(240);
    expect(state.fold).toBe(HEIGHT);

    requests[0].resolve(false);
    await advanceAnimations(0);
    await advanceAnimations(240);

    expect(space.current()).toBe(1);
    expect(state.fold).toBeNull();
  });

  it("picks the card up where it is while it settles", async () => {
    const { motion, slide, swipe } = await setUp();
    swipe(80);
    await advanceAnimations(90);

    motion.grab();
    motion.drag(20);

    expect(slide.current()).toBe(60);
  });

  it("keeps two rows independent", async () => {
    const first = await setUp();
    const second = await setUp();
    first.swipe(120);
    await advanceAnimations(120);
    second.swipe(-120);
    first.requests[0].resolve(false);
    second.requests[0].resolve(true);
    await advanceAnimations(0);

    await advanceAnimations(240);
    await advanceAnimations(180);

    expect(first.slide.current()).toBe(0);
    expect(first.state.saves).toBe(0);
    expect(second.space.current()).toBe(0);
    expect(second.state.saves).toBe(1);
  });

  it("opens an arriving row once its height is known", async () => {
    const { motion, space, state } = await setUp();
    motion.measure(0);
    motion.arrive();
    expect(space.current()).toBe(0);

    motion.measure(HEIGHT);
    expect(state.fold).toBe(HEIGHT);
    await advanceAnimations(180);

    expect(space.current()).toBe(1);
    expect(state.fold).toBeNull();
  });

  it("goes straight to the final state with reduced motion", async () => {
    const { requests, slide, space, state, swipe } = await setUp({ reducedMotion: true });
    swipe(120);
    expect(slide.current()).toBe(WIDTH);
    await advanceAnimations(0);
    expect(space.current()).toBe(0);

    requests[0].resolve(false);
    await advanceAnimations(0);
    expect(slide.current()).toBe(0);
    expect(space.current()).toBe(1);
    expect(state.fold).toBeNull();
  });

  it("finishes at once when reduced motion turns on mid-slide", async () => {
    const { motion, slide, space, state, swipe } = await setUp();
    swipe(120);
    await advanceAnimations(100);

    state.reducedMotion = true;
    motion.finish();
    expect(slide.current()).toBe(WIDTH);
    await advanceAnimations(0);

    expect(space.current()).toBe(0);
  });

  it("stays closed and untouchable when remounted during a save, then moves on", async () => {
    const { motion, requests, space, state } = await setUp({ closed: true });
    const pending = Promise.withResolvers<boolean>();
    void motion.resume(pending.promise);

    expect(space.current()).toBe(0);
    expect(motion.canGrab()).toBe(false);
    void motion.tend();
    expect(requests).toHaveLength(0);

    pending.resolve(true);
    await advanceAnimations(0);
    expect(state.saves).toBe(1);
  });

  it("reopens a remounted row when the save it joined fails", async () => {
    const { motion, space, state } = await setUp({ closed: true });
    void motion.resume(Promise.resolve(false));
    await advanceAnimations(0);
    expect(state.fold).toBe(HEIGHT);

    await advanceAnimations(180);
    expect(space.current()).toBe(1);
    expect(state.fold).toBeNull();
    expect(motion.canGrab()).toBe(true);
  });

  it("does not send again when a returning card is pushed back toward the middle", async () => {
    const { requests, slide, state, swipe } = await setUp();
    swipe(120);
    await advanceAnimations(240);
    requests[0].resolve(false);
    await advanceAnimations(0);
    expect(slide.current()).toBe(WIDTH);

    swipe(-40);
    expect(state.armed).toBe(false);
    await advanceAnimations(180);

    expect(requests).toHaveLength(1);
    expect(slide.current()).toBe(0);
  });

  it("releases the save when the row leaves the screen mid-slide", async () => {
    const { motion, requests, state, swipe } = await setUp();
    swipe(120);
    requests[0].resolve(true);

    motion.stop();
    await advanceAnimations(0);

    expect(state.rowClosed).toBe(true);
  });
});
