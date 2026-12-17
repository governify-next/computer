# Changelog

## [1.3.0](https://github.com/governify-next/computer/compare/v1.2.0...v1.3.0) (2026-12-17)


### Features

* **events:** serialize event config to JSON schema ([70f9746](https://github.com/governify-next/computer/commit/70f9746f9be737b37b9ad1705f7f7372c35f81cb))
* **events:** serialize event config to JSON schema ([25b8b11](https://github.com/governify-next/computer/commit/25b8b11aac520a042fb936a2eea31590af16740b))
* implement GitLab events ([604d90a](https://github.com/governify-next/computer/commit/604d90a2b9c844a3c150ae583fef2f1005d525c7))
* implement GitLab events ([9ff5526](https://github.com/governify-next/computer/commit/9ff552692a9c75e388f00170828c56ba838db2b1))
* new release ([df91616](https://github.com/governify-next/computer/commit/df916163b58f0382b0712176146416c1c278a3a3))
* restore Github ProjectV2 historical events ([0cdcfc2](https://github.com/governify-next/computer/commit/0cdcfc2d27be2e2c748b0862fca22399218a2ce6))


### Bug Fixes

* ensure fetchServiceToken is awaited before starting the server ([5a8f69b](https://github.com/governify-next/computer/commit/5a8f69bf4725c669d9a86fb3c4b4dffe109f0de0))
* unify authentication scheme to BearerAuth across API endpoints ([ad1a073](https://github.com/governify-next/computer/commit/ad1a073cac286ae21f7e790d1fce226b65f23cb2))

## [1.2.0](https://github.com/governify-next/computer/compare/v1.1.1...v1.2.0) (2026-09-29)


### Features

* add @oas-tools/oas-telemetry for enhanced telemetry support ([7210cd0](https://github.com/governify-next/computer/commit/7210cd02ee0a98c2e1de6dda7962444294e933e0))
* new version ([1e260fd](https://github.com/governify-next/computer/commit/1e260fdb828683763f627a216d2e003efb38f79d))


### Bug Fixes

* allow free-form strings in the status column array and unify schemas into a common class ([f950430](https://github.com/governify-next/computer/commit/f950430ce191c1e842cbfcf0206ba840b3a88b91))
* restore events to snapshot items fetcher ([db94209](https://github.com/governify-next/computer/commit/db942092f403ffe2b71d35352da82b70a5507ae5))

## [1.1.1](https://github.com/governify-next/computer/compare/v1.1.0...v1.1.1) (2026-09-19)


### Bug Fixes

* handle null values in issueType for GitHub events ([e16f5dd](https://github.com/governify-next/computer/commit/e16f5dd517c9bf84edb0046fdeb31cdb416ff2be))
* handle null values in issueType for GitHub events when boards dont use types in items ([e96c0f2](https://github.com/governify-next/computer/commit/e96c0f2d0839bb8231da1a4daebc934d8eb60f49))
* new version ([dd7e878](https://github.com/governify-next/computer/commit/dd7e87885a6e145a24880b2eb57cf268337de77e))

## [1.1.0](https://github.com/governify-next/computer/compare/v1.0.0...v1.1.0) (2026-09-14)

### Features

- adapt GitHub events for compatibility with historical fetchers and UCLM tpa ([c1546c0](https://github.com/governify-next/computer/commit/c1546c08256c4a31f45ada459fca9c1e6ccc9141))
- enhance GitHub event processing with timeline support ([8c08f0f](https://github.com/governify-next/computer/commit/8c08f0f73188da9f36175ee59b2fd5d0716343ef))
- enhance metric computation documentation with detailed status resolution ([546f0a8](https://github.com/governify-next/computer/commit/546f0a8333e9cf83f447d51d003586ad875451b3))
- implement fetcher integration and authentication middleware ([df39b9c](https://github.com/governify-next/computer/commit/df39b9c5c0c20794dd156729b46c21bec7dbef62))
- introduce temporal context handling in event and metric processing ([407ba19](https://github.com/governify-next/computer/commit/407ba19b9049b4d1cc196a10ce9a1551737015ff))

### Bug Fixes

- manejo de errores ([030f2ad](https://github.com/governify-next/computer/commit/030f2ad3d329e7b29299974dc8c38362090c949e))
- mejorar manejo de errores y actualizar validaciones en la integración del colector ([1a05da7](https://github.com/governify-next/computer/commit/1a05da7431b7fe69d54bbcb584e3102527bbe6f8))

### Miscellaneous Chores

- prepare v1.1.0 release ([869ca35](https://github.com/governify-next/computer/commit/869ca357c664d4adcb99e68529c2180d6fdf8125))
- release 1.1.0 ([50f0ce7](https://github.com/governify-next/computer/commit/50f0ce722afa02ca74450dbcb7085de004b36e4b))

## 1.0.0 (2026-05-14)

### Features

- add aggregator endpoints and validation schemas to Swagger documentation ([7ec392e](https://github.com/governify-next/computer/commit/7ec392ea35fe1393cf1be1d86ec21b064b07d4db))
- add bluejay metrics and utility functions for period calculations ([62ab574](https://github.com/governify-next/computer/commit/62ab5749697160187b3e407b9408a8c897e640fc))
- add Docker workflow for building and pushing images ([63e4c01](https://github.com/governify-next/computer/commit/63e4c01d25f5861270a2335786d7fcfb1d833095))
- add event routes, controllers, and services; refactor metric service and validation logic ([4b6a479](https://github.com/governify-next/computer/commit/4b6a479a9e04a6c5dc410b0d3196656e1c7deeb0))
- add generateStates endpoint for batch state creation ([2ca6601](https://github.com/governify-next/computer/commit/2ca660187e09955000ac449cd88f45e840c6bc72))
- add health check for collector service and swagger update ([d654f66](https://github.com/governify-next/computer/commit/d654f6633a3e5ee19fe981bcd8cdc4bb72c2bc26))
- add interfaces for audit, metric, state, and window configurations ([2f658b6](https://github.com/governify-next/computer/commit/2f658b64aafa47b410593c4562b3ea417b5737a1))
- add isAsync query parameter to fetchResults generation endpoint ([0331e2c](https://github.com/governify-next/computer/commit/0331e2cd1c9040f77fe858b40e4b0c0cac15a8b1))
- add jsonwebtoken for authentication in collector integration ([efe0660](https://github.com/governify-next/computer/commit/efe06604e6d88f349e3b5c6dab96e29a3c2ff636))
- add metric processing routes and controller ([20dacda](https://github.com/governify-next/computer/commit/20dacdaeab9e5810e74034470fcdb0238443ca7c))
- add metrics retrieval endpoints and validation middleware ([84f14b9](https://github.com/governify-next/computer/commit/84f14b9bc20e8c74d5f21cbbc3a36d114c102878))
- add process configuration validation to event and metric routes ([4c821fd](https://github.com/governify-next/computer/commit/4c821fdc89c2b51749e4a48c9d4e8f286d3bbde5))
- add state generation endpoint and related model updates ([f8e8d25](https://github.com/governify-next/computer/commit/f8e8d25bdc37c5576fc21cdb1d3e7b51904aba63))
- add state search functionality with query building ([254d963](https://github.com/governify-next/computer/commit/254d963816d2e79d11a15517869a91418ff42279))
- add state validation middleware and update routes ([a21d576](https://github.com/governify-next/computer/commit/a21d576807a0f18a8c2a40a52e5b5578296c0ea7))
- add validateMetric function and route for metric validation ([7e5e032](https://github.com/governify-next/computer/commit/7e5e03263d11049155d57b8ee679dcbd2826ae7b))
- add zod validation schemas for metric and audit configurations ([5bd867f](https://github.com/governify-next/computer/commit/5bd867f1a5711f67b1ba49bc9af261a0c43f929b))
- añadir eventos de la familia de pull requests ([b83add6](https://github.com/governify-next/computer/commit/b83add687d0e2b4125759c06d21b53a0089fd5ac))
- enhance compute metric validation ([14398cc](https://github.com/governify-next/computer/commit/14398ccea82e25a8ba38d40943d1e4d20f6b522c))
- enhance db logging ([f25f786](https://github.com/governify-next/computer/commit/f25f786113f118bee192540f599e84ab8810ab14))
- enhance logger with colorized output ([8f303b3](https://github.com/governify-next/computer/commit/8f303b37820fc763d28c7f43b2c98dffa58cc442))
- enhance metric processing with error handling for validation ([730546c](https://github.com/governify-next/computer/commit/730546c4c819b52da180e300a951d007276ad344))
- enhance metric processing with new fetch logic ([eff1db7](https://github.com/governify-next/computer/commit/eff1db7bacc0785d235af44ed1d4a74a0feb94f3))
- enhance metric validation with express-validator ([0b7fcc2](https://github.com/governify-next/computer/commit/0b7fcc2b9383b01702ae4b873449d493d47d0b05))
- enhance state management with CRUD operations ([5b30f87](https://github.com/governify-next/computer/commit/5b30f87f52dc97a48107e1f90c5c7a1363f09878))
- environment setup update ([cc8c447](https://github.com/governify-next/computer/commit/cc8c447be374e8c68ec072be335cfd66029504dc))
- first release ([0d46e2c](https://github.com/governify-next/computer/commit/0d46e2c77eb0b538ec01d92f826240f26f8fc501))
- implement aggregator functionality ([9610fb9](https://github.com/governify-next/computer/commit/9610fb9e310322d963665f0300f0ab73929f6dd4))
- implement event processing and metric computation ([a5b60d8](https://github.com/governify-next/computer/commit/a5b60d8e9a80ed3d5c9afd2bdd9a0fa81ac1eee5))
- implement fetcher validation and integration with collector service ([e092f52](https://github.com/governify-next/computer/commit/e092f526f3451f5880f9f85084bf20187a5b0d30))
- implement JWT authentication middleware and update swagger ([3ff4d78](https://github.com/governify-next/computer/commit/3ff4d78991aabf31353d8e509124ef12ec69bcf9))
- implement metric logic and related types and services ([1fbdaa6](https://github.com/governify-next/computer/commit/1fbdaa6caa16fb4550e8e90758558cd607cea3e4))
- implement metric processing in state generation and update related types ([3ab096e](https://github.com/governify-next/computer/commit/3ab096e2c5f2a2c57b053eefcfb5a24eaccf0f83))
- implement polling logic in collector integration ([c1ea461](https://github.com/governify-next/computer/commit/c1ea46143fe77a2d2d93403ab73ccc135cfaa4ce))
- implementación inicial eventos zenhub ([bd06b79](https://github.com/governify-next/computer/commit/bd06b795812d4789403991aaece907606fee958f))
- initialize Express API with TypeScript, MongoDB, and Swagger documentation ([98600f7](https://github.com/governify-next/computer/commit/98600f73d5a36d85ef0407f7b0353495daa8ad8e))
- metric validation ([b31a6dc](https://github.com/governify-next/computer/commit/b31a6dc85eb446e18ee9186f75e3bbee00bd5014))
- metrics and event logic ([e710274](https://github.com/governify-next/computer/commit/e710274092ffd2019ff0ac1dd57ee56b409e0acc))
- redis connection logic and caching functionality ([f81a8be](https://github.com/governify-next/computer/commit/f81a8beff4e3164c8a9ee245329207d380cc09d7))
- refactor metric processing logic ([aff6e6f](https://github.com/governify-next/computer/commit/aff6e6fc009c5eb70d058495af9c565e9ae65dff))
- refactor metrics to events, update processing logic and validation ([87a7da4](https://github.com/governify-next/computer/commit/87a7da4bff810c066a895dc1c1c96b5dc8549f9c))
- refactor state retrieval and generation logic ([b70bb65](https://github.com/governify-next/computer/commit/b70bb65356265db01124aad0d95c81f7acd353bd))
- release action workflow ([368cbe9](https://github.com/governify-next/computer/commit/368cbe939377373972ee25507a7d406da39d59ab))
- remove user-related routes, controllers, services, and models ([43cbc7a](https://github.com/governify-next/computer/commit/43cbc7a457fd5e71d4bd713cad37402648e41bba))
- rename 'collection' to 'fetcher' in metric schemas ([833906a](https://github.com/governify-next/computer/commit/833906a6dfec7f3f924a717d91c347174dffb33d))
- route authentication for event and metric APIs ([4bb2ec8](https://github.com/governify-next/computer/commit/4bb2ec86b5d8d1aa37f402f44d5e794af36f4376))
- state generation and evaluation logic with improved error handling ([0c8677a](https://github.com/governify-next/computer/commit/0c8677abdf03c789b070d02367fabdbb54743ced))
- state generation and processing metrics with enhanced evaluation logic ([71ca6e2](https://github.com/governify-next/computer/commit/71ca6e2d606d558f030c456fff2bb9167422663e))
- state model ([70f7539](https://github.com/governify-next/computer/commit/70f7539e13382d8d514e7e8ad8c03b6263da1e84))
- state model ([de076f6](https://github.com/governify-next/computer/commit/de076f6da209f9cb07d6e3b0aaadf16075016cd5))
- state repository ([332b58b](https://github.com/governify-next/computer/commit/332b58b35b50118673e959f263954fa2fcf873c7))
- swagger for states ([aa4c03b](https://github.com/governify-next/computer/commit/aa4c03bb245f051d65adae00ee8aa3b1c681b3b6))
- update API documentation ([2529867](https://github.com/governify-next/computer/commit/2529867f816f13b6b3b29b03bbbd8b69b27ce54e))
- update environment configuration for reporter service ([28089f4](https://github.com/governify-next/computer/commit/28089f42563761ad39669c8c5eb6969f2ac1761f))
- update JWT_SECRET format in environment configuration ([1eee3d4](https://github.com/governify-next/computer/commit/1eee3d43d7fccb20fcf7d8902cd8a352f784e3c0))
- versión inicial básica de las métricas del tpa ([f2cdf83](https://github.com/governify-next/computer/commit/f2cdf832806e581d1c3697bce147132188201b76))

### Bug Fixes

- async support for state generation ([84d16a2](https://github.com/governify-next/computer/commit/84d16a209d909db2e05aa35d05a6989866b73066))
- auditConfig optional in metricValidate ([d4e6118](https://github.com/governify-next/computer/commit/d4e61183ad1238bf42a63352ee27304292970e8d))
- cambiar a enfoque legacy evento de bekerley ([f37f864](https://github.com/governify-next/computer/commit/f37f864854a61f0522e40e8f1b3826ee1adfb12b))
- correct variable name in validateAggregator function ([98cf690](https://github.com/governify-next/computer/commit/98cf6906905df872e6ebe5d512ff7d2f0ac82d66))
- fetcher config schemas to fetcherIds ([a7c9a26](https://github.com/governify-next/computer/commit/a7c9a267f86b2a168ad8e4bc4a2cd14ccdc83b93))
- function name in collector integration ([87170b4](https://github.com/governify-next/computer/commit/87170b4d828fdb9451afc0735971c5c90688cc26))
- rename script to processScript ([59b92f4](https://github.com/governify-next/computer/commit/59b92f4326c99fd0fb6d076826f08864cf1c2d13))
- rename service authentication middleware ([4ab6bd0](https://github.com/governify-next/computer/commit/4ab6bd099268c6eddcec1c5cba406b6203e018a4))
- saltar issues con ramas con referencias nulas ([f7c6266](https://github.com/governify-next/computer/commit/f7c62661bb3169d6885402979927a1101a9a2032))
- update Docker image tag to governifynext/computer:develop ([766fc87](https://github.com/governify-next/computer/commit/766fc87b16144c23ea3af9bf66c8cb215149dc0d))
- update fetcher name and rename inject script function ([b3c4d66](https://github.com/governify-next/computer/commit/b3c4d66ecc055d82db0ac79449f53f773de667b9))
- update MongoURI to use boot configuration ([ed991b4](https://github.com/governify-next/computer/commit/ed991b4babe88930e1bb37dab8584694c2b1a2da))
- update PORT in .env.example to 5903 ([3b79881](https://github.com/governify-next/computer/commit/3b79881d4813a12f316845cbdcfcccab04fdcd15))
- update port to 5903 ([c4c74bc](https://github.com/governify-next/computer/commit/c4c74bc72245838b759c5d8147b816fadf698d53))
- update service name from computator to computer ([a82f319](https://github.com/governify-next/computer/commit/a82f3192230bfbf9c440c304faaa8135ceb4843d))
- update service name from reporter to computator ([9d6caf0](https://github.com/governify-next/computer/commit/9d6caf057e1c4dc9179131b827f46f6f3748e024))
