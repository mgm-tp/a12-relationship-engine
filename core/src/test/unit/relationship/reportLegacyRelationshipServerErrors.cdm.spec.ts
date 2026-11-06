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
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

import type { ScdmDataHolderShape } from "../../../internal/cdm/cdd/redux/dhReducersImpl.js";
import { reportLegacyRelationshipServerErrors } from "../../../internal/relationship/platform/relationshipDataProvider/server/reportLegacyRelationshipServerErrors.js";
import { RelationshipSelectors } from "../../../internal/relationship/selectors.js";
import { createActivity, createDataHolder } from "../../utils/activity.js";

const ACTIVITY_ID = "cdm-activity-1";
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

const error = {
	relationshipName: "PostAddress",
	errorText: "Too many links.",
	errorTextKey: "re.error.upperBound",
	errorCode: "UPPER_BOUND_REACHED",
	language: "en"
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

	vi.spyOn(FormEngineSelectors, "engineState").mockReturnValue(((state: unknown) => {
		captures.push(state);

		return { models: { formModel } };
	}) as never);

	return captures;
}

describe("reportLegacyRelationshipServerErrors — legacy CDM activities", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("places the entry for a legacy CDM activity by reading Form Engine state through the CDD adapter", async () => {
		const activity = cddActivity(cddDocument);
		const captures = mockFormEngineSelectors();

		vi.spyOn(RelationshipSelectors, "relationshipBindings").mockReturnValue((() => [
			{ elementId: "relElement1", details: { relationshipName: "PostAddress" } }
		]) as never);

		const { returnValue, effects } = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [error])
			.withState({ activities: { [ACTIVITY_ID]: activity } })
			.silentRun();

		expect(returnValue).toBe(true);
		expect(effects.put).toHaveLength(3);
		expect(captures).toHaveLength(1);

		const capturedState = captures[0] as { activities: { [ACTIVITY_ID]: typeof activity } };
		const projectedActivity = capturedState.activities[ACTIVITY_ID];
		const projectedHolder = projectedActivity.dataHolders?.[0];

		expect(projectedHolder?.data).toEqual({ document: cddDocument });
		expect(activity.dataHolders?.[0]?.data).toEqual({ cddState: { cachedCdd: { cdd: cddDocument } } });
	});

	it("returns false for a legacy CDM activity whose CDD is not cached", async () => {
		const activity = cddActivity(undefined);
		const captures = mockFormEngineSelectors();

		vi.spyOn(RelationshipSelectors, "relationshipBindings").mockReturnValue((() => [
			{ elementId: "relElement1", details: { relationshipName: "PostAddress" } }
		]) as never);

		const { returnValue, effects } = await expectSaga(reportLegacyRelationshipServerErrors, ACTIVITY_ID, [error])
			.withState({ activities: { [ACTIVITY_ID]: activity } })
			.silentRun();

		expect(returnValue).toBe(false);
		expect(effects.put).toBeUndefined();
		expect(captures).toHaveLength(0);
	});
});
