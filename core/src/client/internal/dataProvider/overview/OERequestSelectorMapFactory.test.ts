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

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type {
	OverviewModel,
	RequestSelectorMap as OERequestSelectorMap
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { QueryBuilder } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { createOERelationshipRequestSelectorMap } from "./OERequestSelectorMapFactory.js";
import type { LoadListDocumentsConfigWithDescriptor } from "./types.js";

const RELATIONSHIP_MODEL = "Rel1";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const OVERVIEW_MODEL = "SelectedOverviewModel";

// Test-only stubs: the code under test only reads `header.id`/`header.annotations`.
const documentModel = { header: { id: "doc-model" } } as DocumentModel;
const overviewModel = { header: { id: OVERVIEW_MODEL } } as OverviewModel;

function selectedHolder(instanceId: string, sourceDocRef: string | null): object {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId },
		slices: {
			id: instanceId,
			uiConfiguration: {
				relationshipName: RELATIONSHIP_MODEL,
				targetRole: TARGET_ROLE,
				component: { selectedItemsOverviewModel: OVERVIEW_MODEL }
			},
			sourceEntity: { docRef: sourceDocRef, role: SOURCE_ROLE },
			formModelPath: null
		}
	};
}

function linkAddedChange(linkId: string, sourceDocRef: string, targetDocRef: string): object {
	return {
		kind: "linkAdded",
		linkId,
		linkRef: {
			id: linkId,
			linkDescriptor: {
				relationshipModel: RELATIONSHIP_MODEL,
				entities: [
					{ role: SOURCE_ROLE, docRef: sourceDocRef },
					{ role: TARGET_ROLE, docRef: targetDocRef }
				]
			}
		}
	};
}

function stateWithHoldersAndChangelog(dataHolders: object[], changes: object[]): object {
	return {
		activities: {
			"activity-1": {
				id: "activity-1",
				// No `instance`: these cases are about a holder that names no source document.
				descriptor: { section: "Relationships", model: "Product-document" },
				dataHolders: [
					...dataHolders,
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
				]
			}
		},
		models: {
			applicationModel: { content: { modules: [] } },
			modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] },
			models: {}
		}
	};
}

function buildConfig(dataHolderDescriptor?: Activity.DataHolderDescriptor): LoadListDocumentsConfigWithDescriptor {
	return {
		activityId: "activity-1",
		documentModel,
		overviewModel,
		dataHolderDescriptor,
		query: { id: "q1", type: "LIST_DOCUMENTS", paging: { pageNumbers: [0], pageSize: 10 } }
	};
}

const DESCRIPTOR_A: Activity.DataHolderDescriptor = { type: "selected", feature: "relationship", instanceId: "i-A" };
const DESCRIPTOR_B: Activity.DataHolderDescriptor = { type: "selected", feature: "relationship", instanceId: "i-B" };

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.overview.OERequestSelectorMapFactory", () => {
	const rsm: OERequestSelectorMap = createOERelationshipRequestSelectorMap();
	const state = stateWithHoldersAndChangelog(
		[selectedHolder("i-A", "src-A"), selectedHolder("i-B", "src-B")],
		[linkAddedChange("link-A", "src-A", "tgt-A-selecting"), linkAddedChange("link-B", "src-B", "tgt-B-selecting")]
	);

	test("descriptor-collision: resolves the SECOND sibling's own source when its descriptor is given", () => {
		const requests = rsm.loadListDocuments(buildConfig(DESCRIPTOR_B))(state);
		const expectedConstraint = QueryBuilder.or(QueryBuilder.exactMatch("/__meta/docRef", "tgt-B-selecting")).build();

		expect(requests[0].params.query.constraint).toEqual(expectedConstraint);
	});

	test("fallback (no descriptor): resolves by overview-model id only, colliding on the FIRST sibling", () => {
		const requests = rsm.loadListDocuments(buildConfig(undefined))(state);
		const expectedConstraint = QueryBuilder.or(QueryBuilder.exactMatch("/__meta/docRef", "tgt-A-selecting")).build();

		expect(requests[0].params.query.constraint).toEqual(expectedConstraint);
	});

	test("selectingDocs source-scoping: descriptor A's request constraint contains only A's selecting docRefs", () => {
		const requests = rsm.loadListDocuments(buildConfig(DESCRIPTOR_A))(state);
		const expectedConstraint = QueryBuilder.or(QueryBuilder.exactMatch("/__meta/docRef", "tgt-A-selecting")).build();

		expect(requests[0].params.query.constraint).toEqual(expectedConstraint);
	});

	test("unresolved source (docRef null): widens to activity-wide selectingDocs via `|| undefined`", () => {
		const unresolvedState = stateWithHoldersAndChangelog(
			[selectedHolder("i-A", null)],
			[linkAddedChange("link-A", "src-A", "tgt-A-selecting"), linkAddedChange("link-B", "src-B", "tgt-B-selecting")]
		);
		const requests = rsm.loadListDocuments(buildConfig(DESCRIPTOR_A))(unresolvedState);
		const expectedConstraint = QueryBuilder.or(
			QueryBuilder.exactMatch("/__meta/docRef", "tgt-A-selecting"),
			QueryBuilder.exactMatch("/__meta/docRef", "tgt-B-selecting")
		).build();

		expect(requests[0].params.query.constraint).toEqual(expectedConstraint);
	});
});
