/**
 * Shared helpers for processing subscribe_entities state diff format.
 * Used by entity-subscription-manager.
 *
 * @see https://developers.home-assistant.io/docs/api/websocket#subscribe_entities
 */

import type {
  EntityDiff,
  EntityState as HassEntityState,
} from '../../ws/entities';
import type { HassEntity } from '../../ws/types';

const COMPRESSED_STATE = 's';
const COMPRESSED_ATTRIBUTES = 'a';

export function compressedToEntityState(
  entityId: string,
  comp: HassEntityState,
): HassEntity {
  const last_changed = new Date(comp.lc * 1000).toISOString();
  return {
    entity_id: entityId,
    state: comp.s,
    attributes: comp.a ?? {},
    last_changed,
    last_updated: comp.lu
      ? new Date(comp.lu * 1000).toISOString()
      : last_changed,
  };
}

/** Structural equality for JSON-like attribute values. */
function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null ||
    Array.isArray(a) !== Array.isArray(b)
  ) {
    return false;
  }
  const aRec = a as Record<string, unknown>;
  const bRec = b as Record<string, unknown>;
  const aKeys = Object.keys(aRec);
  if (aKeys.length !== Object.keys(bRec).length) return false;
  return aKeys.every(
    (key) => Object.hasOwn(bRec, key) && valuesEqual(aRec[key], bRec[key]),
  );
}

/**
 * True when two states carry the same value, ignoring object identity and
 * `context`. Used to drop redundant deliveries, e.g. the `subscribe_entities`
 * add event repeating what the `hass.states` snapshot already gave us, or a
 * resubscribe re-sending every entity.
 */
export function isSameEntityState(a: HassEntity, b: HassEntity): boolean {
  return (
    a.entity_id === b.entity_id &&
    a.state === b.state &&
    a.last_changed === b.last_changed &&
    a.last_updated === b.last_updated &&
    valuesEqual(a.attributes, b.attributes)
  );
}

export function isMeaningfulChange(diff: EntityDiff): boolean {
  const add = diff['+'];
  const remove = diff['-'];
  return (
    add?.[COMPRESSED_STATE] !== undefined ||
    add?.[COMPRESSED_ATTRIBUTES] !== undefined ||
    (remove?.a?.length !== undefined && remove.a.length > 0)
  );
}

export function applyDiff(
  current: HassEntity,
  entityId: string,
  diff: EntityDiff,
): HassEntity {
  const add = diff['+'];
  const remove = diff['-'];
  let state = current.state;
  let last_changed = current.last_changed;
  let last_updated = current.last_updated;
  const attributes = { ...current.attributes };

  if (add) {
    if (add.s !== undefined) state = add.s;
    if (add.a) Object.assign(attributes, add.a);
    // HA omits `lu` when it equals `lc`, so `lc` sets both (matches
    // home-assistant-js-websocket's states.ts).
    if (add.lc) {
      last_updated = last_changed = new Date(add.lc * 1000).toISOString();
    } else if (add.lu) {
      last_updated = new Date(add.lu * 1000).toISOString();
    }
  }
  if (remove?.a) {
    for (const key of remove.a) delete attributes[key];
  }

  return {
    entity_id: entityId,
    state,
    attributes,
    last_changed,
    last_updated,
  };
}
