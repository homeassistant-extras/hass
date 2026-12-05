import type { DeviceRegistryEntry } from '../../data/device/device_registry';
import type { HomeAssistant } from '../../types';

/**
 * Retrieves a device from `hass.devices`.
 */
export const getDevice = (
  hass: HomeAssistant,
  deviceId: string,
): DeviceRegistryEntry | undefined => {
  const device = hass.devices[deviceId];
  if (!device) return undefined;

  return {
    id: device.id,
    config_entries: device.config_entries,
    config_entry_id: device.config_entry_id,
    identifiers: device.identifiers,
    manufacturer: device.manufacturer,
    model: device.model,
    model_id: device.model_id,
    name: device.name,
    name_by_user: device.name_by_user,
    serial_number: device.serial_number,
  };
};

/**
 * Returns the config entry ids a device belongs to.
 * Prefers `config_entry_id` (HA 2026.8+) and falls back to the deprecated
 * `config_entries` list for older Home Assistant versions.
 */
export const getDeviceConfigEntryIds = (
  device: DeviceRegistryEntry,
): string[] => {
  if (device.config_entry_id) return [device.config_entry_id];
  return device.config_entries ?? [];
};

/**
 * Whether a device belongs to any of the given config entries.
 */
export const isDeviceInConfigEntries = (
  device: DeviceRegistryEntry,
  entryIds: string[],
): boolean =>
  getDeviceConfigEntryIds(device).some((id) => entryIds.includes(id));
