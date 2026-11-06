/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

// tag::observeLinkAdded[]
import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";

import type { Middleware } from "redux";
import type { SagaGenerator } from "typed-redux-saga";
import { put, takeEvery } from "typed-redux-saga";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { ActivityActions } from "@com.mgmtp.a12.client/client-core";
import type { Changelog } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { QueryVariableSelectors } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { RelationshipEngineActions } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

const onLinkAddedAnalyticsMiddleware: Middleware = () => (next) => (action) => {
	const result = next(action);

	if (RelationshipEngineActions.Events.linkAdded.match(action)) {
		const { activityId, linkRef } = action.payload;
		// Send an analytics event; the same pattern applies to `linkDeleted` and `onDraftingLinkClicked`.
		reportLinkAddedAnalytics(activityId, linkRef.linkDescriptor.relationshipModel);
	}

	return result;
};
// end::observeLinkAdded[]

// tag::recordChange[]

function recordManualChangelogEntry(activityId: string, change: Changelog.Change) {
	reportChange(change);

	// Programmatic changelog write — the same command used internally to record structural changes.
	return RelationshipEngineActions.Commands.addChangeLog({ activityId, change });
}
// end::recordChange[]

// tag::reloadOnValuesChange[]

// A real project lists the specific data holders it cares about; here, the Category candidates
// list whose query references the product's type — see `Product-form-binding-Relations-...RuM`.
const CATEGORY_CANDIDATES_DATA_HOLDER: Activity.DataHolderDescriptor = {
	type: "available",
	feature: "relationship",
	instanceId: "Product-form-binding-Relations-section-cat01_RuM__DualPaneSelection"
};

/** Reloads the dependent lists whenever the placeholders they carry resolve to something else. */
function useReloadOnValuesChange(activityId: string): void {
	const dispatch = useDispatch();
	// The descriptor names the holder, so the map carries the keys its queries reference and nothing else.
	const values = useSelector(QueryVariableSelectors.values(activityId, CATEGORY_CANDIDATES_DATA_HOLDER));
	// Without this the hook re-requests the data the activity has just loaded.
	const loadedValues = useRef(values);

	useEffect(() => {
		if (loadedValues.current === values) {
			return;
		}

		loadedValues.current = values;

		dispatch(
			ActivityActions.loadData({
				activityId,
				dataHolderDescriptors: [CATEGORY_CANDIDATES_DATA_HOLDER]
			})
		);
		// The selector is memoized, so this fires when a value really changed, not on every dispatch.
	}, [activityId, values, dispatch]);
}
// end::reloadOnValuesChange[]

// tag::customReload[]

/** Reloads the lists that depend on the product's type on demand, without observing the changelog. */
function* reloadCandidatesOnButtonClick(): SagaGenerator<void> {
	yield* takeEvery(isReloadButtonClicked, reloadDependentLists);
}

function* reloadDependentLists(action: ReloadButtonClicked): SagaGenerator<void> {
	const { activityId } = action.payload;

	yield* put(
		ActivityActions.loadData({
			activityId,
			dataHolderDescriptors: [CATEGORY_CANDIDATES_DATA_HOLDER]
		})
	);
}
// end::customReload[]

declare function reportLinkAddedAnalytics(activityId: string, relationshipModel: string): void;
declare function reportChange(change: Changelog.Change): void;
declare function isReloadButtonClicked(action: unknown): boolean;
interface ReloadButtonClicked {
	readonly type: string;
	readonly payload: { readonly activityId: string };
}

export {
	onLinkAddedAnalyticsMiddleware,
	recordManualChangelogEntry,
	useReloadOnValuesChange,
	reloadCandidatesOnButtonClick
};
