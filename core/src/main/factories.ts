// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";
import type { SagaGenerator } from "typed-redux-saga";

import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import type { ApplicationSaga } from "@com.mgmtp.a12.client/client-core";
import type { ActivityReducers } from "@com.mgmtp.a12.client/client-core";
import type { FormEngineSagaOptions, FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";

import {
	createRelationshipEngineDataProvider,
	type RelationshipEngineDataProviderOptions,
	createRelationshipEngineDynamicLinkFormDataProvider
} from "../client/index.js";
import {
	createRelationshipEngineSagas,
	RelationshipEngineDataReducers,
	createRelationshipEngineMiddlewares,
	type RelationshipEngineMiddlewareOptions
} from "../store/index.js";
import {
	type RelationshipEngineFormModelMap,
	createRelationshipEngineFormModelMap,
	type RelationshipEngineFormModelMapOptions,
	useRelationshipEngineFormEngineEnablements
} from "../view/index.js";

import {
	createRelationshipEngineFormEngineOptions,
	createRelationshipEngineDocumentDescriptorSelector
} from "./formEngineOptions.js";

/**
 * Configuration of factories for relationship engine components
 * @experimental
 */
export namespace RelationshipEngineFactories {
	export function createSagas(
		config?: ApplicationSaga.Configuration,
		options?: RelationshipEngineMiddlewareOptions
	): (() => SagaGenerator<void>)[] {
		return [createRelationshipEngineSagas(options)];
	}

	export function createDataReducers(): ActivityReducers.DataReducer[] {
		return RelationshipEngineDataReducers;
	}

	export type MiddlewareOptions = RelationshipEngineMiddlewareOptions;
	export function createMiddlewares(options?: RelationshipEngineMiddlewareOptions): Middleware[] {
		return createRelationshipEngineMiddlewares(options);
	}

	export type DataProviderOptions = RelationshipEngineDataProviderOptions;

	export function createDataProviders(options?: DataProviderOptions): DataProvider[] {
		return [createRelationshipEngineDataProvider(options), createRelationshipEngineDynamicLinkFormDataProvider()];
	}

	export function createFormModelMap(options?: RelationshipEngineFormModelMapOptions): RelationshipEngineFormModelMap {
		return createRelationshipEngineFormModelMap(options);
	}

	/** Creates Form Engine saga options with the RE document descriptor selector pre-wired. */
	export function createFormEngineSagaOptions(options?: FormEngineSagaOptions): FormEngineSagaOptions {
		return createRelationshipEngineFormEngineOptions(options);
	}

	/** Returns a `documentDescriptorSelector` for use with Form Engine saga options, with an optional override. */
	export function createDocumentDescriptorSelector(
		override?: FormEngineSagaOptions["documentDescriptorSelector"]
	): FormEngineSagaOptions["documentDescriptorSelector"] {
		return createRelationshipEngineDocumentDescriptorSelector(override);
	}

	/** Returns the `enablements` for the given Activity's form view, with the buttons Relationship Engine determines should be disabled merged additively over an optional `base` — never re-enabling a button `base` already disabled. */
	export function useFormEngineEnablements(
		activityId: string,
		base?: FormEngineViews.FormEngineProps["enablements"]
	): FormEngineViews.FormEngineProps["enablements"] {
		return useRelationshipEngineFormEngineEnablements(activityId, base);
	}
}
