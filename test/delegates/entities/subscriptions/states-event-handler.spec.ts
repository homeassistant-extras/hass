import { expect } from 'chai';
import { StatesEventHandler } from '../../../../src/delegates/entities/subscriptions';
import type { HomeAssistant } from '../../../../src/types';
import type { StatesUpdates } from '../../../../src/ws/entities';
import type { HassEntity } from '../../../../src/ws/types';

describe('StatesEventHandler', () => {
  it('processes ev.a (add) and ev.r (remove) for subscribed entities', () => {
    const listeners = new Map<
      string,
      Set<(s: HassEntity | undefined) => void>
    >();
    const state = new Map<string, HassEntity>();
    const calls: Array<HassEntity | undefined> = [];

    const set = new Set<(s: HassEntity | undefined) => void>();
    set.add((s) => calls.push(s));
    listeners.set('light.a', set);

    const hass = { states: {} } as unknown as HomeAssistant;
    const handler = new StatesEventHandler(listeners, state, hass);

    // Add: ev.a
    const evAdd: StatesUpdates = {
      a: {
        'light.a': {
          s: 'on',
          a: { brightness: 255 },
          c: '',
          lc: 0,
          lu: 0,
        },
      },
      c: {},
    };
    handler.handle(evAdd);
    expect(state.get('light.a')).to.deep.include({
      entity_id: 'light.a',
      state: 'on',
      attributes: { brightness: 255 },
    });
    expect(calls).to.have.length(1);
    expect(calls[0]).to.deep.include({ state: 'on' });

    // Remove: ev.r
    calls.length = 0;
    const evRemove: StatesUpdates = { r: ['light.a'], c: {} };
    handler.handle(evRemove);
    expect(state.has('light.a')).to.be.false;
    expect(calls).to.have.length(1);
    expect(calls[0]).to.be.undefined;
  });

  describe('ev.a for an entity already known', () => {
    const known: HassEntity = {
      entity_id: 'light.a',
      state: 'on',
      attributes: { brightness: 255, modes: ['a', 'b'] },
      last_changed: '1970-01-01T00:00:10.000Z',
      last_updated: '1970-01-01T00:00:20.000Z',
    };
    const comp = {
      s: 'on',
      a: { brightness: 255, modes: ['a', 'b'] },
      c: '',
      lc: 10,
      lu: 20,
    };

    const setup = () => {
      const calls: Array<HassEntity | undefined> = [];
      const listeners = new Map([
        ['light.a', new Set([(s: HassEntity | undefined) => calls.push(s)])],
      ]);
      const state = new Map<string, HassEntity>([['light.a', known]]);
      const hass = { states: {} } as unknown as HomeAssistant;
      return {
        calls,
        state,
        handler: new StatesEventHandler(listeners, state, hass),
      };
    };

    it('stays quiet and keeps the existing object when nothing changed', () => {
      const { calls, state, handler } = setup();
      handler.handle({ a: { 'light.a': comp }, c: {} });
      expect(calls).to.have.length(0);
      expect(state.get('light.a')).to.equal(known);
    });

    it('notifies when the state differs', () => {
      const { calls, state, handler } = setup();
      handler.handle({ a: { 'light.a': { ...comp, s: 'off' } }, c: {} });
      expect(calls).to.have.length(1);
      expect(calls[0]).to.deep.include({ state: 'off' });
      expect(state.get('light.a')).to.not.equal(known);
    });

    it('notifies when a nested attribute differs', () => {
      const { calls, handler } = setup();
      handler.handle({
        a: { 'light.a': { ...comp, a: { brightness: 255, modes: ['a'] } } },
        c: {},
      });
      expect(calls).to.have.length(1);
    });

    it('notifies when last_updated differs', () => {
      const { calls, handler } = setup();
      handler.handle({ a: { 'light.a': { ...comp, lu: 30 } }, c: {} });
      expect(calls).to.have.length(1);
    });
  });
});
