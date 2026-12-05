import { expect } from 'chai';
import type { DeviceRegistryEntry } from '../../../src/data/device/device_registry';
import {
  getDevice,
  getDeviceConfigEntryIds,
  isDeviceInConfigEntries,
} from '../../../src/delegates/retrievers/device';
import type { HomeAssistant } from '../../../src/types';

describe('device.ts', () => {
  let mockHass: HomeAssistant;

  beforeEach(() => {
    mockHass = {
      devices: {
        'device-123': {
          id: 'device-123',
          config_entries: ['config-123'],
          config_entry_id: 'config-123',
          identifiers: [['litterrobot', 'device-123']],
          manufacturer: 'Whisker',
          model: 'LR5',
          model_id: 'model-123',
          name: 'Living Room Light',
          name_by_user: 'user name',
          serial_number: 'LR5-12345',
        },
      },
      entities: {},
      states: {},
      language: 'en',
      localize: () => '',
      callWS: () => undefined as never,
      connection: {} as HomeAssistant['connection'],
    } as unknown as HomeAssistant;
  });

  describe('getDevice', () => {
    it('returns only DeviceRegistryEntry fields', () => {
      expect(getDevice(mockHass, 'device-123')).to.deep.equal({
        id: 'device-123',
        config_entries: ['config-123'],
        config_entry_id: 'config-123',
        identifiers: [['litterrobot', 'device-123']],
        manufacturer: 'Whisker',
        model: 'LR5',
        model_id: 'model-123',
        name: 'Living Room Light',
        name_by_user: 'user name',
        serial_number: 'LR5-12345',
      });
    });

    it('returns undefined when not found', () => {
      expect(getDevice(mockHass, 'missing')).to.be.undefined;
    });
  });

  describe('getDeviceConfigEntryIds / isDeviceInConfigEntries', () => {
    it('prefers config_entry_id over the deprecated config_entries', () => {
      const device = {
        config_entry_id: 'new',
        config_entries: ['old'],
      } as DeviceRegistryEntry;

      expect(getDeviceConfigEntryIds(device)).to.deep.equal(['new']);
      expect(isDeviceInConfigEntries(device, ['other', 'new'])).to.be.true;
      expect(isDeviceInConfigEntries(device, ['old'])).to.be.false;
    });

    it('falls back to config_entries, then to nothing', () => {
      const legacy = { config_entries: ['a', 'b'] } as DeviceRegistryEntry;
      expect(getDeviceConfigEntryIds(legacy)).to.deep.equal(['a', 'b']);
      expect(isDeviceInConfigEntries(legacy, ['b'])).to.be.true;

      const bare = {} as DeviceRegistryEntry;
      expect(getDeviceConfigEntryIds(bare)).to.deep.equal([]);
      expect(isDeviceInConfigEntries(bare, ['a'])).to.be.false;
    });
  });
});
