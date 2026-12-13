import {
  APP_BASE_HREF,
  Location,
  LocationChangeListener,
  LocationStrategy,
  PlatformLocation,
} from '@angular/common';
import { inject, Injectable } from '@angular/core';

interface HiddenLocationState {
  __portalUrl?: string;
  [key: string]: unknown;
}

@Injectable()
export class HiddenPathLocationStrategy extends LocationStrategy {
  private readonly platformLocation = inject(PlatformLocation);
  private readonly baseHref: string;
  private currentPath: string;

  constructor() {
    super();
    const appBaseHref = inject(APP_BASE_HREF, { optional: true });
    this.baseHref =
      appBaseHref ?? (this.platformLocation.getBaseHrefFromDOM() || '/');

    const initialPath = `${this.platformLocation.pathname}${this.platformLocation.search}`;
    this.currentPath = initialPath || '/';

    this.platformLocation.replaceState(
      this.buildState(this.platformLocation.getState(), this.currentPath),
      '',
      this.baseHref,
    );
  }

  override path(): string {
    return this.currentPath;
  }

  override prepareExternalUrl(_internal: string): string {
    return this.baseHref;
  }

  override getState(): unknown {
    return this.platformLocation.getState();
  }

  override pushState(
    state: unknown,
    title: string,
    url: string,
    queryParams: string,
  ): void {
    const fullUrl = this.joinUrl(url, queryParams);
    this.currentPath = fullUrl;
    this.platformLocation.pushState(
      this.buildState(state, fullUrl),
      title,
      this.baseHref,
    );
  }

  override replaceState(
    state: unknown,
    title: string,
    url: string,
    queryParams: string,
  ): void {
    const fullUrl = this.joinUrl(url, queryParams);
    this.currentPath = fullUrl;
    this.platformLocation.replaceState(
      this.buildState(state, fullUrl),
      title,
      this.baseHref,
    );
  }

  override forward(): void {
    this.platformLocation.forward();
  }

  override back(): void {
    this.platformLocation.back();
  }

  override historyGo(relativePosition = 0): void {
    this.platformLocation.historyGo?.(relativePosition);
  }

  override onPopState(fn: LocationChangeListener): void {
    this.platformLocation.onPopState((event) => {
      const state = this.platformLocation.getState() as
        HiddenLocationState | null | undefined;
      this.currentPath = state?.__portalUrl || '/';
      fn(event);
    });
  }

  override getBaseHref(): string {
    return this.baseHref;
  }

  private joinUrl(url: string, queryParams: string): string {
    return `${url || '/'}${Location.normalizeQueryParams(queryParams)}`;
  }

  private buildState(state: unknown, portalUrl: string): HiddenLocationState {
    if (typeof state === 'object' && state !== null) {
      return { ...(state as Record<string, unknown>), __portalUrl: portalUrl };
    }

    return { __portalUrl: portalUrl };
  }
}
