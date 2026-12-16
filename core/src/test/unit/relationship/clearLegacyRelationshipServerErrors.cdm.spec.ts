// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

import type { ScdmDataHolderShape } from "../../../internal/cdm/cdd/redux/dhReducersImpl.js";
import { clearLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/clearLegacyRelationshipServerErrors.js";
import { RelationshipSelectors } from "../../../internal/relationship/selectors.js";
import { createActivity, createDataHolder } from "../../utils/activity.js";

const ACTIVITY_ID = "cdm-activity-1";
const RELATIONSHIP_NAME = "PostAddress";
const cddDocument = { field: "value" };

const formModel = {
	header: { id: "form", name: "form" },
	content: {
		screens: [
			{
				id: "Screen1",
				name: "Screen1",
				type: "Screen",
				screenElements: [{ id: "relElement1", name: "relElement1", type: "CustomScreenElement" }]
			}
		]
	}
};

const descriptor = { model: "ContractCDM" };

function cddActivity(cachedCdd: object | undefined) {
	return createActivity({
		id: ACTIVITY_ID,
		descriptor,
		dataHolders: [
			createDataHolder({
				descriptor,
				dirty: false,
				data: {
					cddState: cachedCdd === undefined ? {} : { cachedCdd: { cdd: cachedCdd } }
				} as ScdmDataHolderShape["data"]
			})
		]
	});
}

function mockFormEngineSelectors() {
	const captures: unknown[] = [];

	// A real Form Engine can only build engine state from the {document}-projected shape; an
	// unprojected (raw CDD-shaped) data holder yields no engine state, just like production.
	vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue(((state: unknown) => {
		captures.push(state);

		const capturedState = state as { activities: Record<string, Activity> };
		const projectedData = capturedState.activities[ACTIVITY_ID]?.dataHolders?.[0]?.data as { document?: unknown };

		return projectedData?.document === undefined ? undefined : { models: { formModel } };
	}) as never);

	return captures;
}

describe("clearLegacyRelationshipServerErrors — legacy CDM activities", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("clears the entry for a legacy CDM activity by reading Form Engine state through the CDD adapter", async () => {
		const activity = cddActivity(cddDocument);
		const captures = mockFormEngineSelectors();

		vi.spyOn(RelationshipSelectors, "relationshipBindings").mockReturnValue((() => [
			{ elementId: "relElement1", details: { relationshipName: RELATIONSHIP_NAME } }
		]) as never);

		const { effects } = await expectSaga(clearLegacyRelationshipServerErrors, ACTIVITY_ID, RELATIONSHIP_NAME)
			.withState({ activities: { [ACTIVITY_ID]: activity } })
			.silentRun();

		expect(effects.put).toHaveLength(1);
		expect(captures).toHaveLength(1);

		const capturedState = captures[0] as { activities: { [ACTIVITY_ID]: typeof activity } };
		const projectedActivity = capturedState.activities[ACTIVITY_ID];
		const projectedHolder = projectedActivity.dataHolders?.[0];

		expect(projectedHolder?.data).toEqual({ document: cddDocument });
		expect(activity.dataHolders?.[0]?.data).toEqual({ cddState: { cachedCdd: { cdd: cddDocument } } });
	});

	it("puts nothing for a legacy CDM activity whose CDD is not cached", async () => {
		const activity = cddActivity(undefined);

		mockFormEngineSelectors();

		vi.spyOn(RelationshipSelectors, "relationshipBindings").mockReturnValue((() => [
			{ elementId: "relElement1", details: { relationshipName: RELATIONSHIP_NAME } }
		]) as never);

		const { effects } = await expectSaga(clearLegacyRelationshipServerErrors, ACTIVITY_ID, RELATIONSHIP_NAME)
			.withState({ activities: { [ACTIVITY_ID]: activity } })
			.silentRun();

		expect(effects.put).toBeUndefined();
	});
});
