// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers.js";
import { describe, it } from "vitest";

import type { Relationship as RelationshipServerApi } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipActions } from "../../../internal/relationship/actions.js";
import { clearLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/clearLegacyRelationshipServerErrors.js";
import type { Relationship } from "../../../internal/relationship/relationship.js";
import { addLinkDoneSaga } from "../../../internal/relationship/sagas/addLinkDone.js";
import * as utils from "../../../internal/relationship/sagas/utils.js";

const ACTIVITY_ID = "activity-1";
const INSTANCE_ID = "instance-1";
const RELATIONSHIP_NAME = "FacilityToRoom";

function candidate(): Relationship.Candidate {
	const linkRef = {
		id: "link-1",
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_NAME,
			entities: [{ role: "source", docRef: "src-1" }]
		}
	} as RelationshipServerApi.LinkRef;

	return { linkRef, document: {} };
}

describe("addLinkDoneSaga handleAddLinkDone", () => {
	it("clears the legacy server errors for the added link's relationship", async () => {
		await expectSaga(addLinkDoneSaga)
			.provide([
				[matchers.call.fn(utils.synchronizeRelevantDataHolders), undefined],
				[matchers.call.fn(clearLegacyRelationshipServerErrors), undefined]
			])
			.dispatch(
				RelationshipActions.Commands.addLink({
					activityId: ACTIVITY_ID,
					instanceId: INSTANCE_ID,
					candidate: candidate()
				})
			)
			.call(clearLegacyRelationshipServerErrors, ACTIVITY_ID, RELATIONSHIP_NAME)
			.silentRun();
	});
});
