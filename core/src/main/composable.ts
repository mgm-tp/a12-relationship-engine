// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship-engine/composable
 */

import { pipe } from "fp-ts/lib/function.js";

import {
	addCustomSagas,
	addDataReducers,
	type RequireFeatures,
	addAdditionalMiddlewares,
	type A12ApplicationConfig,
	type ApplicationWithConfiguredFeature
} from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineFactories } from "./factories.js";

/**
 * Precondition type for the new `withRelationshipEngine` composable.
 *
 * Requires `formEngine` and `overviewEngine` to be configured first.
 * Prevents double-configuration of `relationshipEngine`.
 *
 * @experimental
 */
export type ApplicationWithNewREConfig = RequireFeatures<
	A12ApplicationConfig,
	{
		formEngine: true;
		overviewEngine: true;
		relationshipEngine?: never;
	}
> & { dataProviderOptions?: RelationshipEngineFactories.DataProviderOptions };

/**
 * Composable feature that adds Relationship Engine capabilities to an A12 application; layers
 * on top of `withFormEngine` and `withOverviewEngine`.
 *
 * @remarks
 * **Attachment support**: Applications using CDM activities with attachments must pass
 * `RelationshipEngineFactories.createFormEngineSagaOptions()` via `initialConfig.formEngine.sagas`
 * before the composable chain runs. See the Getting Started guide for the full setup pattern.
 *
 * Pass `dataProviderOptions` (e.g. `requestSelectorMap`) in the config object to customize
 * how the engine builds DataServices requests.
 *
 * `formEngine.middlewares.kernelOptionsProvider` is forwarded to the Relationship Engine's
 * CDM/SCDM field computation.
 *
 * @example
 * ```typescript
 * import { pipe } from "fp-ts/lib/function.js";
 *
 * const initialConfig: ApplicationWithNewREConfig = {
 *   formEngine: { sagas: RelationshipEngineFactories.createFormEngineSagaOptions() },
 *   dataProviderOptions: { requestSelectorMap: myCustomRequestSelectorMap }
 * };
 *
 * const { store, initialActions, Component } = createA12ApplicationSetup(
 *   pipe(initialConfig, withFormEngine, withOverviewEngine, withRelationshipEngine)
 * );
 * ```
 *
 * @experimental
 */
export function withRelationshipEngine<T extends ApplicationWithNewREConfig>(
	cfg: T
): ApplicationWithConfiguredFeature<T, "relationshipEngine"> {
	const enhancedConfig = pipe(
		cfg,
		(c: T) => ({
			...c,
			config: {
				...c.config,
				// Prepend to "win" Form Engine data providers
				dataHandlers: [
					...RelationshipEngineFactories.createDataProviders(c.dataProviderOptions),
					...(c.config?.dataHandlers ?? [])
				]
			}
		}),
		(c: T) => addDataReducers(...RelationshipEngineFactories.createDataReducers())(c),
		(c: T) => addAdditionalMiddlewares(...RelationshipEngineFactories.createMiddlewares())(c),
		(c: T) =>
			addCustomSagas(
				...RelationshipEngineFactories.createSagas(c.config.dataHandlers && { dataHandlers: c.config.dataHandlers }, {
					kernelOptionsProvider: c.formEngine?.middlewares?.kernelOptionsProvider
				})
			)(c)
	);

	return {
		...enhancedConfig,
		configured: {
			...(enhancedConfig.configured ?? {}),
			relationshipEngine: true,
			newRelationshipEngine: true
		}
	} satisfies ApplicationWithConfiguredFeature<T, "relationshipEngine">;
}
