import { expect } from 'chai';
import {
  applyDiff,
  compressedToEntityState,
  isMeaningfulChange,
} from '../../../src/delegates/entities/subscribe-entities';
import type { EntityState as HassEntityState } from '../../../src/ws/entities';
import type { HassEntity } from '../../../src/ws/types';

describe('subscribe-entities', () => {
  describe('compressedToEntityState', () => {
    it('maps compressed state and attributes to EntityState', () => {
      const result = compressedToEntityState('light.kitchen', {
        s: 'on',
        a: { brightness: 128 },
        c: '',
        lc: 0,
        lu: 0,
      });
      expect(result.entity_id).to.equal('light.kitchen');
      expect(result.state).to.equal('on');
      expect(result.attributes).to.deep.equal({ brightness: 128 });
    });

    it('defaults attributes to empty object when a is missing', () => {
      const result = compressedToEntityState('sensor.x', {
        s: '42',
        c: '',
        lc: 0,
        lu: 0,
      } as HassEntityState);
      expect(result.attributes).to.deep.equal({});
    });

    it('derives last_updated from lu when present', () => {
      const result = compressedToEntityState('light.kitchen', {
        s: 'on',
        c: '',
        lc: 1000,
        lu: 2000,
      } as HassEntityState);
      expect(result.last_changed).to.equal('1970-01-01T00:16:40.000Z');
      expect(result.last_updated).to.equal('1970-01-01T00:33:20.000Z');
    });

    it('falls back to last_changed when lu is undefined', () => {
      const result = compressedToEntityState('light.kitchen', {
        s: 'on',
        c: '',
        lc: 1000,
      } as HassEntityState);
      expect(result.last_changed).to.equal('1970-01-01T00:16:40.000Z');
      expect(result.last_updated).to.equal(result.last_changed);
    });
  });

  describe('isMeaningfulChange', () => {
    it('is true when state is added', () => {
      expect(isMeaningfulChange({ '+': { s: 'on' } })).to.be.true;
    });

    it('is true when attributes are added', () => {
      expect(isMeaningfulChange({ '+': { a: { x: 1 } } })).to.be.true;
    });

    it('is true when attributes are removed', () => {
      expect(isMeaningfulChange({ '-': { a: ['brightness'] } })).to.be.true;
    });

    it('is false for empty diff', () => {
      expect(isMeaningfulChange({})).to.be.false;
    });

    it('is false when add only has unrelated keys', () => {
      expect(isMeaningfulChange({ '+': { c: '' } })).to.be.false;
    });

    it('is false when remove has empty attribute list', () => {
      expect(isMeaningfulChange({ '-': { a: [] } })).to.be.false;
    });
  });

  describe('applyDiff', () => {
    const base = (): HassEntity => ({
      entity_id: 'light.x',
      state: 'off',
      attributes: { brightness: 100 },
      last_changed: '1970-01-01T00:00:00.000Z',
      last_updated: '1970-01-01T00:00:00.000Z',
    });

    it('updates state from add.s', () => {
      const current = base();
      const next = applyDiff(current, 'light.x', { '+': { s: 'on' } });
      expect(next.state).to.equal('on');
      expect(next.entity_id).to.equal('light.x');
    });

    it('merges add.a into attributes', () => {
      const current = base();
      const next = applyDiff(current, 'light.x', {
        '+': { a: { color_mode: 'hs' } },
      });
      expect(next.attributes).to.deep.equal({
        brightness: 100,
        color_mode: 'hs',
      });
    });

    it('removes keys listed in remove.a', () => {
      const current = base();
      const next = applyDiff(current, 'light.x', {
        '-': { a: ['brightness'] },
      });
      expect(next.attributes).to.deep.equal({});
    });

    it('sets last_changed and last_updated from add.lc', () => {
      const next = applyDiff(base(), 'light.x', { '+': { s: 'on', lc: 10 } });
      expect(next.last_changed).to.equal('1970-01-01T00:00:10.000Z');
      expect(next.last_updated).to.equal('1970-01-01T00:00:10.000Z');
    });

    it('sets only last_updated from add.lu', () => {
      const next = applyDiff(base(), 'light.x', {
        '+': { a: { brightness: 50 }, lu: 20 },
      });
      expect(next.last_changed).to.equal('1970-01-01T00:00:00.000Z');
      expect(next.last_updated).to.equal('1970-01-01T00:00:20.000Z');
    });

    it('lets add.lc win over add.lu', () => {
      const next = applyDiff(base(), 'light.x', { '+': { lc: 10, lu: 20 } });
      expect(next.last_updated).to.equal('1970-01-01T00:00:10.000Z');
    });
  });
});
