// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { debounce, put, select, type SagaGenerator } from "typed-redux-saga";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { ActivityActions, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import { Changelog, RelationshipEngineActions } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

/** Section of the showcase entry that reloads by itself, as opposed to the manual counterpart. */
const AUTOMATIC_RELOAD_SECTION = "Relationships";

/** The parent field the candidate query of the Category (Dual) tab references. */
const PRODUCT_TYPE_FIELD = { documentModelName: "Product-document", path: ["Properties", "type"] };

const CATEGORY_AVAILABLE_ITEMS_DATA_HOLDER: Activity.DataHolderDescriptor = {
	type: "available",
	feature: "relationship",
	instanceId: "Product-form-binding-Relations-section-cat01_RuM__DualPaneSelection"
};

const DEBOUNCE_MS = 300;

/** Reloads the category candidates when the product's type changes, on the entry opted into the automatic policy. */
export function* reloadOnProductTypeChangeSaga(): SagaGenerator<void> {
	yield* debounce(
		DEBOUNCE_MS,
		[RelationshipEngineActions.Commands.addChangeLog, RelationshipEngineActions.Commands.addChangeLogs],
		handleChange
	);
}

function* handleChange(
	action: Action<
		RelationshipEngineActions.Commands.AddChangeLogPayload | RelationshipEngineActions.Commands.AddChangeLogsPayload
	>
): SagaGenerator<void> {
	const { activityId } = action.payload;
	const changes = "changes" in action.payload ? action.payload.changes : [action.payload.change];

	// Reload for the one field the candidate query names; any other edit leaves the list alone.
	if (!changes.some(isProductTypeChange)) {
		return;
	}

	const activity = yield* select(ActivitySelectors.activityById(activityId));

	if (activity?.descriptor.section !== AUTOMATIC_RELOAD_SECTION) {
		return;
	}

	yield* put(
		ActivityActions.loadData({
			activityId,
			dataHolderDescriptors: [CATEGORY_AVAILABLE_ITEMS_DATA_HOLDER]
		})
	);
}

function isProductTypeChange(change: Changelog.Change): boolean {
	if (!Changelog.DocChanged.isInstance(change) || !change.path) {
		return false;
	}

	const path = change.path.map(function elementName(step) {
		return step.elementName;
	});

	return (
		change.documentModelName === PRODUCT_TYPE_FIELD.documentModelName &&
		path.join("/") === PRODUCT_TYPE_FIELD.path.join("/")
	);
}
