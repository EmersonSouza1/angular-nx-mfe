import { initFederation } from '@angular-architects/native-federation';
import { renderBootstrapError } from './app/core/bootstrap-error';
import { loadPortalRuntimeConfig } from './app/core/runtime-config.loader';

loadPortalRuntimeConfig()
  .then((config) => initFederation(config.federationManifestUrl))
  .then(() => import('./bootstrap'))
  .catch((err) => renderBootstrapError(err));
