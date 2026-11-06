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
