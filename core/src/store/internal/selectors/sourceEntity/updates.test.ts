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

import { vi, test, expect, describe, afterEach } from "vitest";

import type { DocumentGraph } from "../../state.js";
import type { FormModelIndex } from "../../utils/formModelLookup.js";
import { ModelSelectors } from "../model.js";

import { updates } from "./updates.js";

const ACTIVITY_ID = "test-activity";

const EMPTY_FM_INDEX: FormModelIndex = {
	byId: {},
	ancestorDetachedRepeatById: {},
	elementIdByUiModelId: {},
	pathById: {}
};

// Spies rather than vi.mock: a hoisted module mock does not apply when another test file has
// already loaded the module into the shared registry (vitest runs with isolate: false).
function mockFormModelIndex(fmIndex: FormModelIndex | undefined): void {
	vi.spyOn(ModelSelectors, "formModelIndex").mockReturnValue(() => fmIndex);
}

function mockRootDocumentModel(): void {
	vi.spyOn(ModelSelectors, "rootDocumentModel").mockReturnValue(() => undefined);
}

function availableItemsDataHolder(docRef: string | null, role: string, relationshipName: string): object {
	return {
		descriptor: { type: "available", feature: "relationship", instanceId: "instance-1" },
		slices: {
			id: "elementId",
			uiConfiguration: { relationshipName },
			sourceEntity: { docRef, role },
			formModelPath: null
		}
	};
}

function documentGraphWithLink(relationshipName: string, sourceRole: string, sourceDocRef: string): DocumentGraph {
	return {
		documents: { byDocRef: {} },
		links: {
			byId: {
				"link-1": {
					linkRef: {
						id: "link-1",
						linkDescriptor: {
							relationshipModel: relationshipName,
							entities: [
								{ role: sourceRole, docRef: sourceDocRef },
								{ role: "targetRole", docRef: "doc-target" }
							]
						}
					}
				}
			},
			linkIdsByDocId: {}
		},
		changelogIndex: 0
	};
}

function stateWith(dataHolders: object[], documentGraph?: DocumentGraph): object {
	const documentGraphHolder = documentGraph
		? [{ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph }]
		: [];

	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { type: "selected", feature: "relationship" },
				dataHolders: [...dataHolders, ...documentGraphHolder]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.updates", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("returns an empty array when there are no data holders", () => {
		mockFormModelIndex(EMPTY_FM_INDEX);
		mockRootDocumentModel();

		const result = updates(ACTIVITY_ID)(stateWith([]));

		expect(result).toEqual([]);
	});

	test("returns an empty array when the document graph is missing", () => {
		mockFormModelIndex(EMPTY_FM_INDEX);
		mockRootDocumentModel();

		const holder = availableItemsDataHolder(null, "sourceRole", "Rel");

		const result = updates(ACTIVITY_ID)(stateWith([holder]));

		expect(result).toEqual([]);
	});

	test("returns an empty array when the form model index is missing", () => {
		mockFormModelIndex(undefined);
		mockRootDocumentModel();

		const holder = availableItemsDataHolder(null, "sourceRole", "Rel");
		const documentGraph = documentGraphWithLink("Rel", "sourceRole", "doc-source");

		const result = updates(ACTIVITY_ID)(stateWith([holder], documentGraph));

		expect(result).toEqual([]);
	});

	test("resolves an update for a holder whose source docRef changed via a matching link", () => {
		mockFormModelIndex(EMPTY_FM_INDEX);
		mockRootDocumentModel();

		const holder = availableItemsDataHolder(null, "sourceRole", "Rel");
		const documentGraph = documentGraphWithLink("Rel", "sourceRole", "doc-source");

		const result = updates(ACTIVITY_ID)(stateWith([holder], documentGraph));

		expect(result).toEqual([
			{
				descriptor: { type: "available", feature: "relationship", instanceId: "instance-1" },
				sourceEntity: { docRef: "doc-source", role: "sourceRole" }
			}
		]);
	});
});
