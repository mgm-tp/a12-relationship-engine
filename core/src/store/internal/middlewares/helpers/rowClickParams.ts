// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { Events, OverviewEngineActions } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { RelationshipEngineActions } from "../../actions.js";

/**
 * @internal
 */
export interface RowClickParams {
	activityId: string;
	dataHolderDescriptor: Activity.DataHolderDescriptor;
	documentId: string;
	linkId?: string;
}

/**
 * @internal
 */
export function extractEventRowClickParams(action: unknown, eventName: string): RowClickParams | undefined {
	if (OverviewEngineActions.event.match(action) && Events.onRowButtonClicked.match(action.payload.engineAction)) {
		const { activityId, engineAction, dataHolderDescriptor } = action.payload;
		const { documentId, linkId } = engineAction.payload;

		if (!dataHolderDescriptor || engineAction.payload.rowActionModel?.event !== eventName) {
			return undefined;
		}

		return { activityId, documentId, linkId, dataHolderDescriptor };
	}

	if (OverviewEngineActions.event.match(action) && Events.onRowClicked.match(action.payload.engineAction)) {
		const { activityId, engineAction, dataHolderDescriptor } = action.payload;
		const { documentId, linkId } = engineAction.payload;

		if (!dataHolderDescriptor || engineAction.payload.customEvent !== eventName) {
			return undefined;
		}

		return { activityId, documentId, linkId, dataHolderDescriptor };
	}

	if (RelationshipEngineActions.Events.onDraftingLinkClicked.match(action)) {
		const { activityId, documentId, linkId, dataHolderDescriptor, customEvent } = action.payload;

		if (!dataHolderDescriptor || customEvent !== eventName) {
			return undefined;
		}

		return { activityId, documentId, linkId, dataHolderDescriptor };
	}

	if (RelationshipEngineActions.Events.onDraftingRowClicked.match(action)) {
		const { activityId, documentId, linkId, dataHolderDescriptor, customEvent } = action.payload;

		if (!dataHolderDescriptor || customEvent !== eventName) {
			return undefined;
		}

		return { activityId, documentId, linkId, dataHolderDescriptor };
	}

	return undefined;
}

/**
 * @internal
 */
export function extractDefaultRowClickParams(action: unknown): RowClickParams | undefined {
	if (OverviewEngineActions.event.match(action)) {
		const { activityId, engineAction, dataHolderDescriptor } = action.payload;

		if (!dataHolderDescriptor || !Events.onRowClicked.match(engineAction)) {
			return undefined;
		}

		const { documentId, linkId, customEvent } = engineAction.payload;

		if (customEvent !== undefined) {
			return undefined;
		}

		return { activityId, documentId, linkId, dataHolderDescriptor };
	}

	if (RelationshipEngineActions.Events.onDraftingRowClicked.match(action)) {
		const { activityId, documentId, linkId, dataHolderDescriptor } = action.payload;

		return { activityId, documentId, linkId, dataHolderDescriptor };
	}

	if (RelationshipEngineActions.Events.onDraftingLinkClicked.match(action)) {
		const { activityId, documentId, linkId, dataHolderDescriptor } = action.payload;

		return { activityId, documentId, linkId, dataHolderDescriptor };
	}

	return undefined;
}
