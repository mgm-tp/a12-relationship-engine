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

import { test, expect, describe } from "vitest";

import type { ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineDataHolder } from "../../index.js";
import type { RelationshipEngineActions } from "../../index.js";

import { handleInitDataHolders } from "./initDataHolders.js";

interface TestInitDataHoldersPayload extends RelationshipEngineActions.Commands.InitDataHoldersPayload {
	readonly modelsInScene: ReferencedModel.Instance[];
	readonly modelGraph: ModelGraph;
}

describe("handleInitDataHolders", () => {
	// Document Graph creation is unconditional (CDM or not, see init.ts's JSDoc) — a leaf child
	// claimed via `hasChangelogBearingParent` (utils.ts) legitimately has `instances: []`, and
	// still yields both base holders.
	test("instances: [] still yields a ChangelogDataHolder and a DocumentGraphDataHolder", () => {
		const result = handleInitDataHolders([], buildAction({ instances: [] }));

		expect(result).toHaveLength(2);
		expect(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(result[0])).toBe(true);
		expect(RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(result[1])).toBe(true);
	});

	function buildAction(payload: {
		instances: RelationshipEngineActions.Commands.UiModelInstance[];
	}): Action<TestInitDataHoldersPayload> {
		return {
			type: "RelationshipEngine/Command/INIT_DATA_HOLDERS",
			payload: {
				activityId: "child",
				instances: payload.instances,
				modelsInScene: [],
				modelGraph: { documentModels: [], relationshipModels: [], composeDocumentModels: [] }
			}
		};
	}
});
