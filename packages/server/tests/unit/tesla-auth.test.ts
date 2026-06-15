import { beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { buildAuthUrl, exchangeCode } from '../../src/tesla/tesla-auth.js';

vi.mock('axios', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('tesla-auth Fleet flow', () => {
  const postMock = vi.mocked(axios.post);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds a Fleet auth URL that explicitly requests charging scope upgrades', () => {
    const url = new URL(buildAuthUrl('EU', 'challenge-123', 'state-123', {
      client_id: 'client-id',
      redirect_uri: 'http://localhost:8080/callback',
    }));

    expect(url.origin).toBe('https://auth.tesla.com');
    expect(url.searchParams.get('scope')).toContain('vehicle_charging_cmds');
    expect(url.searchParams.get('prompt_missing_scopes')).toBe('true');
    expect(url.searchParams.get('require_requested_scopes')).toBe('true');
  });

  it('exchanges Fleet auth codes against the Fleet token endpoint with audience and scope', async () => {
    postMock.mockResolvedValue({
      data: {
        access_token: 'access-token',
        refresh_token: 'refresh-token',
        token_type: 'Bearer',
        expires_in: 28800,
        scope: 'openid offline_access vehicle_device_data vehicle_charging_cmds energy_device_data',
      },
    } as any);

    await exchangeCode('EU', 'auth-code', 'verifier-123', {
      client_id: 'client-id',
      client_secret: 'client-secret',
      redirect_uri: 'http://localhost:8080/callback',
    });

    expect(postMock).toHaveBeenCalledTimes(1);
    const [url, body, config] = postMock.mock.calls[0] ?? [];
    expect(url).toBe('https://fleet-auth.prd.vn.cloud.tesla.com/oauth2/v3/token');
    expect(body).toBeInstanceOf(URLSearchParams);

    const params = body as URLSearchParams;
    expect(params.get('grant_type')).toBe('authorization_code');
    expect(params.get('audience')).toBe('https://fleet-api.prd.eu.vn.cloud.tesla.com');
    expect(params.get('scope')).toContain('vehicle_charging_cmds');
    expect(config).toMatchObject({
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
    });
  });
});
