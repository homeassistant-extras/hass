import { expect } from 'chai';
import { compareWaterHeaterOperationMode } from '../../src/data/water_heater';

describe('water_heater.ts', () => {
  describe('compareWaterHeaterOperationMode', () => {
    it('orders modes according to OPERATION_MODES', () => {
      expect(compareWaterHeaterOperationMode('electric', 'eco')).to.be.lessThan(
        0,
      );
      expect(compareWaterHeaterOperationMode('off', 'gas')).to.be.greaterThan(
        0,
      );
      expect(compareWaterHeaterOperationMode('eco', 'eco')).to.equal(0);
    });
  });
});
