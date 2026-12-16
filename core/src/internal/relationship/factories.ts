// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type { SagaGenerator } from "typed-redux-saga";

import type { DataProvider, ApplicationSaga } from "@com.mgmtp.a12.client/client-core";

import type { RequestSelectorMap } from "../server-connectors/request-selector-map.js";

import * as RelationshipDataProvider from "./platform/relationshipDataProvider/RelationshipDataProvider.js";
import { addLinkSaga } from "./sagas/addLink.js";
import { addLinkDoneSaga } from "./sagas/addLinkDone.js";
import { addLinkRequestedSaga } from "./sagas/addLinkRequest.js";
import { deleteLinkSaga } from "./sagas/deleteLink.js";
import { filterChangedSaga } from "./sagas/filterChanged.js";
import { initializeDataHoldersSaga } from "./sagas/initializeDataHolders.js";
import { pageChangedSaga } from "./sagas/pageChanged.js";
import { pageExpandedSaga } from "./sagas/pageExpanded.js";
import { sortChangedSaga } from "./sagas/sortChanged.js";

/**
 * Configuration of factories for relationship components
 * @deprecated Use the new architecture's `withRelationshipEngine` instead.
 * @legacy
 */
export namespace RelationshipFactories {
	/**
	 * Creates a list of necessary sagas for the relationship extension.
	 * @deprecated Use the new architecture's `withRelationshipEngine` instead.
	 * @legacy
	 */
	export function createSagas(config: ApplicationSaga.Configuration): (() => SagaGenerator<void>)[] {
		return [
			addLinkSaga,
			addLinkRequestedSaga,
			addLinkDoneSaga,
			deleteLinkSaga,
			filterChangedSaga,
			pageChangedSaga,
			pageExpandedSaga,
			sortChangedSaga,
			() => initializeDataHoldersSaga(config)
		];
	}

	/**
	 * @deprecated Use the new architecture's `withRelationshipEngine` instead.
	 * @legacy
	 */
	export function createRelationshipDataProvider(options?: { requestSelectorMap?: RequestSelectorMap }): DataProvider {
		return RelationshipDataProvider.createRelationshipDataProvider(options);
	}
}
