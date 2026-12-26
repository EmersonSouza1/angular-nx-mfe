const {
  withNativeFederation,
  fromPackageJson,
  shareAngularLocales,
  autoShareScope,
} = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  name: 'portal',
  shareScope: autoShareScope({ level: 'minor' }),
  shared: {
    ...fromPackageJson({
      singleton: true,
      strictVersion: true,
      requiredVersion: 'auto',
    })
      .patch(['@angular/*'], { includeSecondaries: { keepAll: true } })
      .get(),
    ...shareAngularLocales(['pt']),
  },
  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket'],
  features: {
    ignoreUnusedDeps: true,
    denseExternals: true,
    integrityHashes: true,
  },
});
