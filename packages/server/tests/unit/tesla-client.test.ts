import { beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { TeslaClient } from '../../src/tesla/tesla-client.js';

vi.mock('axios', () => ({
  default: {
    create: vi.fn(),
    isAxiosError: vi.fn(),
  },
}));

describe('TeslaClient', () => {
  const ensureValidToken = vi.fn();
  const getMock = vi.fn();
  const createMock = vi.mocked(axios.create);
  const isAxiosErrorMock = vi.mocked(axios.isAxiosError);

  beforeEach(() => {
    vi.clearAllMocks();
    ensureValidToken.mockResolvedValue('fleet-access-token');
    createMock.mockReturnValue({
      get: getMock,
    } as any);
    isAxiosErrorMock.mockReturnValue(false);
  });

  it('rewrites missing charging scope errors into a re-authentication hint', async () => {
    const client = new TeslaClient({
      ensureValidToken,
    } as any);

    const scopeError = new Error('Request failed with status code 403');
    Object.assign(scopeError, {
      response: {
        status: 403,
        data: {
          code: 403,
          message: 'missing scope: vehicle_charging_cmds',
        },
      },
    });

    isAxiosErrorMock.mockReturnValue(true);
    getMock.mockRejectedValue(scopeError);

    await expect(
      client.getChargingHistory('EU', '5YJ3E1EA7KF317000', { accountId: 7, pageNo: 1 }),
    ).rejects.toThrow(
      'Tesla Fleet API request failed (403): missing scope: vehicle_charging_cmds. Re-authenticate this Tesla account from the Tesla Auth page so the stored Fleet token is replaced with one that includes charging scope.',
    );
  });

  it('keeps non-scope axios errors unchanged', async () => {
    const client = new TeslaClient({
      ensureValidToken,
    } as any);

    const genericError = new Error('Request failed with status code 500');
    Object.assign(genericError, {
      response: {
        status: 500,
        data: {
          message: 'internal error',
        },
      },
    });

    isAxiosErrorMock.mockReturnValue(true);
    getMock.mockRejectedValue(genericError);

    await expect(
      client.getChargingHistory('EU', '5YJ3E1EA7KF317000', { accountId: 7, pageNo: 1 }),
    ).rejects.toThrow('Request failed with status code 500');
  });
});
