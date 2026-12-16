// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { pipe } from "fp-ts/lib/function.js";

import {
	addView,
	type View,
	modifyView,
	setConfigured,
	addCustomSagas,
	type RequireFeatures,
	addAdditionalMiddlewares,
	type A12ApplicationConfig,
	type ApplicationWithConfiguredFeature
} from "@com.mgmtp.a12.client/client-core";
import type { FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";
import type { OverviewEngineFactories } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { CRUDFactories } from "./internal/factories.js";
import { CRUDViews } from "./internal/views.js";

/**
 * We use module augmentation to extend the A12ApplicationConfig type with CRUD options
 * This is applied once they import anything from this file
 */
declare module "@com.mgmtp.a12.client/client-core" {
	interface A12ApplicationConfig {
		readonly crud?: {
			readonly viewConfig?: {
				readonly overviewCRUD?: Omit<OverviewEngineFactories.ViewComponentProps, keyof View>;
				readonly formCRUD?: Omit<FormEngineViews.FormEngineProps, keyof View | "widgetMap" | "formModelMap">;
			};
		};
	}
}

/**
 * This describes that CRUD must not exist yet in the config.
 * @experimental
 */
export type ApplicationWithCRUDConfig = RequireFeatures<
	A12ApplicationConfig & { configured: { relationshipEngine: true; overviewEngine: true; formEngine: true } },
	{ crud?: never }
>;

/**
 * Adds CRUD middleware to the application config.
 * @experimental
 */
export const withCRUDMiddleware = <T extends ApplicationWithCRUDConfig>(cfg: T) =>
	addAdditionalMiddlewares(CRUDFactories.createCRUDMiddleware())(cfg);

/**
 * Adds CRUD sagas to the application config.
 * @experimental
 */
export const withCRUDSagas = <T extends ApplicationWithCRUDConfig>(cfg: T) =>
	addCustomSagas(...CRUDFactories.createSagas())(cfg);

export const withOverviewCRUDView = <T extends ApplicationWithCRUDConfig>(cfg: T) =>
	addView("OverviewCRUD", CRUDViews.OverviewEngineView)(cfg);

export const withFormCRUDView = <T extends ApplicationWithCRUDConfig>(cfg: T) => {
	if (cfg.configured.newRelationshipEngine) {
		return addView("FormCRUD", CRUDViews.FormEngineWithRelationshipEngineView)(cfg);
	}

	return addView("FormCRUD", CRUDViews.FormEngineView)(cfg);
};

export const withConfiguredOverviewCRUD = <T extends ApplicationWithCRUDConfig>(cfg: T) =>
	modifyView("OverviewCRUD", (Component) => {
		const crudConfig = cfg.crud?.viewConfig?.overviewCRUD ?? {};

		const Configured: View.ViewComponent = (props) => <Component {...props} {...crudConfig} />;

		// Inherit the wrapped view's progress handling instead of claiming our own.
		Configured.handleProgressIndicator = Component.handleProgressIndicator;

		return Configured;
	})(cfg);

export const withConfiguredFormCRUD = <T extends ApplicationWithCRUDConfig>(cfg: T) =>
	modifyView("FormCRUD", (Component) => {
		const crudConfig = cfg.crud?.viewConfig?.formCRUD ?? {};

		const Configured: View.ViewComponent = (props) => <Component {...props} {...crudConfig} />;

		// Inherit the wrapped view's progress handling instead of claiming our own, though it sets none today.
		Configured.handleProgressIndicator = Component.handleProgressIndicator;

		return Configured;
	})(cfg);

export const withCRUDViews = <T extends ApplicationWithCRUDConfig>(cfg: T) =>
	pipe(cfg, withOverviewCRUDView, withFormCRUDView);

export const withConfiguredCRUDViews = <T extends ApplicationWithCRUDConfig>(cfg: T) =>
	pipe(cfg, withConfiguredOverviewCRUD, withConfiguredFormCRUD);

/**
 * Adds the CRUD extension: the CRUD middleware, the CRUD sagas, the CRUD overview view
 * (`"OverviewCRUD"`) and the CRUD form view (`"FormCRUD"`).
 *
 * @example
 * ```typescript
 * import { pipe } from "fp-ts/lib/function.js";
 * import { withCRUD } from "@com.mgmtp.a12.crud/crud-core";
 *
 * const config = pipe(
 *   initialConfig,
 *   // ...other features (model, model loader, ...)
 *   withDataServicesConfiguration,
 *   withFormEngine,
 *   withOverviewEngine,
 *   withRelationshipEngine,
 *   withCRUD
 * );
 * ```
 *
 * @experimental
 */
export const withCRUD = <T extends ApplicationWithCRUDConfig>(cfg: T): ApplicationWithConfiguredFeature<T, "crud"> =>
	setConfigured<T, "crud">("crud")(
		pipe(cfg, withCRUDMiddleware, withCRUDSagas, withCRUDViews, withConfiguredCRUDViews)
	);

// Re-export for convenience
export { CRUDFactories };
export { CRUDViews };
