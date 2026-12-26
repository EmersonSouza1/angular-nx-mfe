import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  AUTH_PROVIDER,
  DEMO_AUTH_ACCOUNTS,
  LocalAuthProvider,
} from './auth.provider';

describe('LocalAuthProvider', () => {
  let provider: LocalAuthProvider;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    provider = TestBed.inject(LocalAuthProvider);
  });

  it('is provided by default through AUTH_PROVIDER token', () => {
    expect(TestBed.inject(AUTH_PROVIDER)).toBe(provider);
  });

  it('authenticates demo accounts with trimmed case-insensitive email', async () => {
    const admin = DEMO_AUTH_ACCOUNTS[0];
    const user = await firstValueFrom(
      provider.login({
        email: `  ${admin.email.toUpperCase()}  `,
        password: admin.password,
      }),
    );

    expect(user.name).toBe('Ana Silva');
    expect(user.permissions).toContain('fiscal:read');
    expect(user.accessToken).toBeTruthy();

    const viewer = DEMO_AUTH_ACCOUNTS[1];
    const viewerUser = await firstValueFrom(
      provider.login({
        email: viewer.email,
        password: viewer.password,
      }),
    );

    expect(viewerUser.name).toBe('Carlos Lima');
    expect(viewerUser.permissions).toEqual([]);
  });

  it('rejects invalid credentials', async () => {
    await expect(
      firstValueFrom(
        provider.login({
          email: 'admin@portal.local',
          password: 'wrong-password',
        }),
      ),
    ).rejects.toThrow('E-mail ou senha inválidos.');
  });
});
