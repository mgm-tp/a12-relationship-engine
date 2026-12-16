// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm
 * @experimental
 */
import type { Middleware } from "redux";
import type { SagaGenerator } from "typed-redux-saga";

import {
	formEngineSagas,
	createEngineMiddlewares,
	type FormEngineSagaOptions
} from "@com.mgmtp.a12.formengine/formengine-core";

import { cddDocumentDescriptorSelector } from "./cdd/core/documentDescriptorSelector.js";
import { cddFormEngineMiddlewareAdapterFactory } from "./cdd/redux/cddMiddlewareAdapterFactory.js";
import cdmFormEngineChangeLogMiddleware from "./cdd/redux/cdm_fe_changelog.js";
import type { CdmMiddlewareOptions } from "./cdd/redux/middleware-options.js";
import { createScdmComputationMiddleware } from "./cdd/redux/scdm_computations.js";
import { queryRootName } from "./commons/modelUtils.js";
import { createCandidateDataHoldersSaga } from "./dataProvider/loadCandidates.js";
import loadDataMiddleware from "./dataProvider/loadDataMiddleware.js";
import { disableHandlingMiddleware } from "./dataProvider/subactivity/disable-handling-middleware.js";

export { createCddDataProvider } from "./dataProvider/cddDataProvider.js";
export { RESOURCE_KEYS as CDM_RESOURCE_KEYS } from "./languages/index.js";

/**
 * Everything in these modules is part of the experimental SCDM feature.
 *
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const EXPERIMENTAL = true;

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export function cdmSagas(options?: FormEngineSagaOptions): (() => SagaGenerator<void>)[] {
	return [
		createCandidateDataHoldersSaga,
		...formEngineSagas({
			...options,
			documentDescriptorSelector: options?.documentDescriptorSelector ?? cddDocumentDescriptorSelector
		})
	];
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export function createCdmMiddlewares(options?: CdmMiddlewareOptions): Middleware[] {
	return [
		cddFormEngineMiddlewareAdapterFactory(createEngineMiddlewares(options), options?.engineStateSelector),
		loadDataMiddleware,
		createScdmComputationMiddleware(options),
		cdmFormEngineChangeLogMiddleware,
		disableHandlingMiddleware
	];
}

export { queryRootName };
