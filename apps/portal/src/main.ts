import { initFederation } from '@angular-architects/native-federation';
import { renderBootstrapError } from './app/core/bootstrap-error';
import {
  loadFederationManifest,
  loadPortalRuntimeConfig,
} from './app/core/runtime-config.loader';

loadPortalRuntimeConfig()
  .then((config) => loadFederationManifest(config.federationManifestUrl))
  .then((manifest) => initFederation({ ...manifest }))
  .then(() => import('./bootstrap'))
  .catch((err) => renderBootstrapError(err));
