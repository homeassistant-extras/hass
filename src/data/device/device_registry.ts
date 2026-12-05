/**
 * https://github.com/home-assistant/frontend/blob/dev/src/data/device/device_registry.ts
 *
 * Diverges from upstream: adds `config_entry_id` / `config_subentry_id` /
 * `parent_device_id`, which core sends since 2026.8 but the frontend type
 * does not declare yet, and makes `config_entries` optional because core
 * removes it in 2027.8.
 * https://developers.home-assistant.io/blog/2026/08/19/device-registry-websocket-api-changes/
 */

export interface DeviceRegistryEntry {
  id: string;
  /**
   * @deprecated Removed in Home Assistant 2027.8. Use `config_entry_id`, or
   * `isDeviceInConfigEntries` from `delegates/retrievers/device`.
   */
  config_entries?: string[];
  /** The config entry this device belongs to (HA 2026.8+). */
  config_entry_id?: string;
  /** The config subentry this device belongs to (HA 2026.8+). */
  config_subentry_id?: string | null;
  /** Set when this device is a child (logical part) of another device (HA 2026.9+). */
  parent_device_id?: string | null;
  identifiers: [string, string][];
  manufacturer: string | null;
  model: string | null;
  model_id: string | null;
  name: string | null;
  area_id?: string | null;
  name_by_user: string | null;
  serial_number: string | null;
}
