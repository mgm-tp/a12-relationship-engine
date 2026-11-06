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
