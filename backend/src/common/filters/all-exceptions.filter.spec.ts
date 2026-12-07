import { ArgumentsHost } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const createHost = () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ method: 'POST', url: '/api/v1/products' }),
      }),
    } as unknown as ArgumentsHost;
    return { host, status, json };
  };

  it('maps Prisma P2002 unique violation to 409 CONFLICT', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();
    const err = new Prisma.PrismaClientKnownRequestError('Unique failed', {
      code: 'P2002',
      clientVersion: '6.4.0',
    });

    filter.catch(err, host);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        code: 'UNIQUE_CONSTRAINT_VIOLATION',
      }),
    );
  });

  it('maps Prisma P2003 foreign key violation to 400 BAD_REQUEST', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();
    const err = new Prisma.PrismaClientKnownRequestError('FK failed', {
      code: 'P2003',
      clientVersion: '6.4.0',
    });

    filter.catch(err, host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'FOREIGN_KEY_CONSTRAINT_VIOLATION',
      }),
    );
  });

  it('maps Prisma P2025 record not found to 404 NOT_FOUND', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();
    const err = new Prisma.PrismaClientKnownRequestError('Not found', {
      code: 'P2025',
      clientVersion: '6.4.0',
    });

    filter.catch(err, host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        code: 'RECORD_NOT_FOUND',
      }),
    );
  });
});
