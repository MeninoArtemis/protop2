import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { EMPTY_MATERIAL_STATS } from '../inventory-ledger/inventory-ledger.service';
import { CreateMaterialDto } from './dto/create-material.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';
import { MATERIAL_UNITS } from './material-units';
import { MaterialsService } from './materials.service';

describe('Materials DTO & Service', () => {
  describe('DTO validation', () => {
    it('accepts all standardized material units on CreateMaterialDto', async () => {
      for (const unit of MATERIAL_UNITS) {
        const dto = plainToInstance(CreateMaterialDto, {
          name: 'PEBD Reciclado',
          unit,
          minStock: 10,
        });
        const errors = await validate(dto);
        expect(errors).toHaveLength(0);
      }
    });

    it('rejects invalid unit values on CreateMaterialDto and UpdateMaterialDto', async () => {
      const createDto = plainToInstance(CreateMaterialDto, {
        name: 'PEBD Reciclado',
        unit: 'caixa-invalida',
      });
      const createErrors = await validate(createDto);
      expect(createErrors.some((e) => e.property === 'unit')).toBe(true);

      const updateDto = plainToInstance(UpdateMaterialDto, {
        unit: 'tonelada-invalida',
      });
      const updateErrors = await validate(updateDto);
      expect(updateErrors.some((e) => e.property === 'unit')).toBe(true);
    });

    it('allows omitting unit on UpdateMaterialDto (legacy-safe partial update)', async () => {
      const updateDto = plainToInstance(UpdateMaterialDto, {
        name: 'PEBD Atualizado',
        minStock: 25,
      });
      const errors = await validate(updateDto);
      expect(errors).toHaveLength(0);
    });

    it('rejects null values for name and unit on UpdateMaterialDto', async () => {
      const nullUnitDto = plainToInstance(UpdateMaterialDto, { unit: null });
      const nullUnitErrors = await validate(nullUnitDto);
      expect(nullUnitErrors.some((e) => e.property === 'unit')).toBe(true);

      const nullNameDto = plainToInstance(UpdateMaterialDto, { name: null });
      const nullNameErrors = await validate(nullNameDto);
      expect(nullNameErrors.some((e) => e.property === 'name')).toBe(true);
    });
  });

  describe('MaterialsService', () => {
    const baseMaterial = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'PEBD Virgem',
      category: 'Matéria-prima',
      unit: 'kg',
      minStock: 50,
      supplier: 'Braskem',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };

    function createMocks() {
      const tx = {
        material: {
          findUnique: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
        },
        materialEntry: { count: jest.fn() },
        materialConsumption: { count: jest.fn() },
        materialLoss: { count: jest.fn() },
      };

      const prisma = {
        material: {
          findMany: jest.fn(),
          findUnique: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
          delete: jest.fn(),
        },
        materialEntry: {
          count: jest.fn(),
          groupBy: jest.fn(),
        },
        materialConsumption: {
          count: jest.fn(),
          groupBy: jest.fn(),
        },
        materialLoss: {
          count: jest.fn(),
          groupBy: jest.fn(),
        },
        $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      };

      const ledger = {
        lockMaterials: jest.fn().mockResolvedValue(undefined),
        getMaterialStats: jest.fn().mockResolvedValue(EMPTY_MATERIAL_STATS),
        getAllMaterialsStatsMap: jest.fn().mockResolvedValue(new Map()),
      };

      const service = new MaterialsService(prisma as never, ledger as never);
      return { service, prisma, tx, ledger };
    }

    it('returns hasMovements=true in findAll when material has movements and false otherwise', async () => {
      const { service, prisma, ledger } = createMocks();
      const mat2 = { ...baseMaterial, id: '22222222-2222-4222-8222-222222222222', name: 'Pigmento' };
      const mat3 = { ...baseMaterial, id: '33333333-3333-4333-8333-333333333333', name: 'Aditivo' };
      prisma.material.findMany.mockResolvedValue([baseMaterial, mat2, mat3]);
      ledger.getAllMaterialsStatsMap.mockResolvedValue(
        new Map([
          [
            baseMaterial.id,
            {
              boughtQuantity: 100,
              boughtCost: 800,
              usedQuantity: 0,
              lostQuantity: 0,
              stock: 100,
              averageCost: 8,
              stockValue: 800,
            },
          ],
          [mat3.id, EMPTY_MATERIAL_STATS],
        ]),
      );

      const result = await service.findAll();

      expect(result[0].hasMovements).toBe(true);
      expect(result[1].hasMovements).toBe(false);
      expect(result[2].hasMovements).toBe(true);
    });

    it('returns hasMovements=false on create', async () => {
      const { service, prisma } = createMocks();
      prisma.material.create.mockResolvedValue(baseMaterial);

      const result = await service.create({
        name: 'PEBD Virgem',
        category: 'Matéria-prima',
        unit: 'kg',
        minStock: 50,
        supplier: 'Braskem',
      });

      expect(result.hasMovements).toBe(false);
    });

    it('blocks changing unit with MATERIAL_UNIT_LOCKED (409) when material has movements', async () => {
      const { service, tx, ledger } = createMocks();
      tx.material.findUnique.mockResolvedValue(baseMaterial);
      tx.materialEntry.count.mockResolvedValue(1);
      tx.materialConsumption.count.mockResolvedValue(0);
      tx.materialLoss.count.mockResolvedValue(0);

      await expect(
        service.update(baseMaterial.id, { unit: 'un' }),
      ).rejects.toMatchObject({
        code: 'MATERIAL_UNIT_LOCKED',
        status: HttpStatus.CONFLICT,
      });

      expect(ledger.lockMaterials).toHaveBeenCalledWith(tx, [baseMaterial.id]);
      expect(tx.material.update).not.toHaveBeenCalled();
    });

    it('allows updating unit when material has no movements', async () => {
      const { service, tx, ledger } = createMocks();
      tx.material.findUnique.mockResolvedValue(baseMaterial);
      tx.materialEntry.count.mockResolvedValue(0);
      tx.materialConsumption.count.mockResolvedValue(0);
      tx.materialLoss.count.mockResolvedValue(0);
      tx.material.update.mockResolvedValue({ ...baseMaterial, unit: 'un' });

      const result = await service.update(baseMaterial.id, { unit: 'un' });

      expect(ledger.lockMaterials).toHaveBeenCalledWith(tx, [baseMaterial.id]);
      expect(result.unit).toBe('un');
      expect(result.hasMovements).toBe(false);
    });

    it('allows updating other fields without changing unit even when material has movements', async () => {
      const { service, tx, ledger } = createMocks();
      tx.material.findUnique.mockResolvedValue(baseMaterial);
      tx.material.update.mockResolvedValue({ ...baseMaterial, name: 'PEBD Premium' });
      ledger.getMaterialStats.mockResolvedValue({
        boughtQuantity: 10,
        boughtCost: 80,
        usedQuantity: 0,
        lostQuantity: 0,
        stock: 10,
        averageCost: 8,
        stockValue: 80,
      });

      const result = await service.update(baseMaterial.id, { name: 'PEBD Premium' });

      expect(tx.material.update).toHaveBeenCalled();
      expect(result.name).toBe('PEBD Premium');
      expect(result.hasMovements).toBe(true);
    });

    it('locks material row and throws MATERIAL_HAS_MOVEMENTS on remove when movements exist', async () => {
      const { service, tx, ledger } = createMocks();
      tx.material.findUnique.mockResolvedValue(baseMaterial);
      tx.materialEntry.count.mockResolvedValue(0);
      tx.materialConsumption.count.mockResolvedValue(2);
      tx.materialLoss.count.mockResolvedValue(0);

      const error = await service.remove(baseMaterial.id).catch((err: unknown) => err);
      expect(error).toBeInstanceOf(DomainException);
      expect(error).toMatchObject({
        code: 'MATERIAL_HAS_MOVEMENTS',
        status: HttpStatus.CONFLICT,
      });
      expect(ledger.lockMaterials).toHaveBeenCalledWith(tx, [baseMaterial.id]);
      expect(tx.material.delete).not.toHaveBeenCalled();
    });

    it('locks material row and deletes material on remove when no movements exist', async () => {
      const { service, tx, ledger } = createMocks();
      tx.material.findUnique.mockResolvedValue(baseMaterial);
      tx.materialEntry.count.mockResolvedValue(0);
      tx.materialConsumption.count.mockResolvedValue(0);
      tx.materialLoss.count.mockResolvedValue(0);
      tx.material.delete.mockResolvedValue(baseMaterial);

      const result = await service.remove(baseMaterial.id);

      expect(ledger.lockMaterials).toHaveBeenCalledWith(tx, [baseMaterial.id]);
      expect(tx.material.delete).toHaveBeenCalledWith({ where: { id: baseMaterial.id } });
      expect(result).toEqual({ deleted: true, id: baseMaterial.id });
    });
  });
});
