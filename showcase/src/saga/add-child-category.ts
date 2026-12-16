// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, takeLatest, type SagaGenerator } from "typed-redux-saga";

import { ActivityActions, NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";
import { Events, OverviewEngineActions } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { ParentLinkDescriptor } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

export function* addChildCategorySaga(): SagaGenerator<void> {
	yield* takeLatest((action: unknown) => {
		return (
			OverviewEngineActions.event.match(action) &&
			Events.onRowButtonClicked.match(action.payload.engineAction) &&
			action.payload.engineAction.payload.rowActionModel.event === "add-child"
		);
	}, handler);
}

function* handler(action: ReturnType<typeof OverviewEngineActions.event>): SagaGenerator<void> {
	const { engineAction, activityId } = action.payload;

	if (!Events.onRowButtonClicked.match(engineAction)) {
		return;
	}

	const { documentId } = engineAction.payload;

	const parentLinkDescriptor: ParentLinkDescriptor = {
		parentRelationshipName: "CategoryCategory",
		parentRelationshipRole: "ParentCategory",
		parentInstance: documentId
	};
	yield* put(
		ActivityActions.create({
			activityDescriptor: {
				model: "Category-document",
				instance: NEW_INSTANCE_IDENTIFIER,
				section: "Relationships",
				feature: "Form",
				...parentLinkDescriptor
			},
			initiatingActivityId: activityId
		})
	);
}
