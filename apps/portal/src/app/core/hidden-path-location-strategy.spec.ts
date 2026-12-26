import {
  LocationChangeListener,
  LocationStrategy,
  PlatformLocation,
} from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { HiddenPathLocationStrategy } from './hidden-path-location-strategy';

describe('HiddenPathLocationStrategy', () => {
  let strategy: HiddenPathLocationStrategy;
  let popStateHandler: LocationChangeListener | undefined;
  let currentState: unknown;

  const platformLocationMock = {
    pathname: '/fiscal',
    search: '?tab=1',
    getBaseHrefFromDOM: () => '/',
    getState: () => currentState,
    pushState: vi.fn((state: unknown) => {
      currentState = state;
    }),
    replaceState: vi.fn((state: unknown) => {
      currentState = state;
    }),
    onPopState: vi.fn((fn: LocationChangeListener) => {
      popStateHandler = fn;
    }),
    forward: vi.fn(),
    back: vi.fn(),
    historyGo: vi.fn(),
  };

  beforeEach(() => {
    currentState = undefined;
    popStateHandler = undefined;
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        { provide: PlatformLocation, useValue: platformLocationMock },
        { provide: LocationStrategy, useClass: HiddenPathLocationStrategy },
      ],
    });

    strategy = TestBed.inject(LocationStrategy) as HiddenPathLocationStrategy;
  });

  it('masks initial URL to baseHref while preserving initial internal path', () => {
    expect(strategy.path()).toBe('/fiscal?tab=1');
    expect(platformLocationMock.replaceState).toHaveBeenCalledWith(
      { __portalUrl: '/fiscal?tab=1' },
      '',
      '/',
    );
  });

  it('prepareExternalUrl always returns baseHref', () => {
    expect(strategy.prepareExternalUrl('/fiscal/obrigacoes')).toBe('/');
  });

  it('pushState updates internal path while keeping browser URL at baseHref', () => {
    strategy.pushState(
      { page: 2 },
      'Obrigações',
      '/fiscal/obrigacoes',
      'status=OPEN',
    );

    expect(strategy.path()).toBe('/fiscal/obrigacoes?status=OPEN');
    expect(platformLocationMock.pushState).toHaveBeenCalledWith(
      { page: 2, __portalUrl: '/fiscal/obrigacoes?status=OPEN' },
      'Obrigações',
      '/',
    );
  });

  it('replaceState updates internal path while keeping browser URL at baseHref', () => {
    strategy.replaceState(null, 'Início', '/', '');

    expect(strategy.path()).toBe('/');
    expect(platformLocationMock.replaceState).toHaveBeenLastCalledWith(
      { __portalUrl: '/' },
      'Início',
      '/',
    );
  });

  it('onPopState restores internal path from state and invokes listener', () => {
    const listener = vi.fn();
    strategy.onPopState(listener);

    currentState = { __portalUrl: '/fiscal/obrigacoes' };
    const event = { type: 'popstate' } as PopStateEvent;
    popStateHandler?.(event);

    expect(strategy.path()).toBe('/fiscal/obrigacoes');
    expect(listener).toHaveBeenCalledWith(event);
  });

  it('restores __portalUrl from history state on reload when pathname is baseHref', () => {
    TestBed.resetTestingModule();
    currentState = { __portalUrl: '/fiscal/obrigacoes' };
    const reloadLocationMock = {
      ...platformLocationMock,
      pathname: '/',
      search: '',
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: PlatformLocation, useValue: reloadLocationMock },
        { provide: LocationStrategy, useClass: HiddenPathLocationStrategy },
      ],
    });

    const reloadedStrategy = TestBed.inject(
      LocationStrategy,
    ) as HiddenPathLocationStrategy;

    expect(reloadedStrategy.path()).toBe('/fiscal/obrigacoes');
    expect(reloadLocationMock.replaceState).toHaveBeenLastCalledWith(
      { __portalUrl: '/fiscal/obrigacoes' },
      '',
      '/',
    );
  });
});
