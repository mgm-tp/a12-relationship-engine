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

// Covers: ChangelogSelectors.effectiveChanges — doc-side folding, exclusions, ordering baselines.
// Link-accumulator scenarios (add/delete/modify state machine) live in effectiveChanges.linkAccumulator.test.ts.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { DocumentGraph } from "../../state.js";
import type { Changelog } from "../../state.js";

import { effectiveChanges } from "./effectiveChanges.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeLinkRef(linkId: string, sourceDocRef: string, targetDocRef: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: SOURCE_ROLE, docRef: sourceDocRef },
				{ role: TARGET_ROLE, docRef: targetDocRef }
			]
		}
	};
}

function linkAdded(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function linkDeleted(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function docAdded(docRef: string, overrides: Partial<Changelog.DocAdded> = {}): Changelog.DocAdded {
	return { kind: "docAdded", docRef, document: {}, documentModelName: "TestDoc", ...overrides };
}

function docChanged(
	docRef: string,
	overrides: Partial<Changelog.DocChanged.DocumentReplacement> = {}
): Changelog.DocChanged.DocumentReplacement {
	return { kind: "docChanged", docRef, document: {}, documentModelName: "TestDoc", ...overrides };
}

function stateWithChangelog(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { model: "RootModel", instance: "root-doc-1" },
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges", () => {
	test("a later docChanged is absorbed by an earlier docAdded for the same docRef", () => {
		const state = stateWithChangelog([
			docAdded("doc-1", { document: { a: 1 } }),
			docChanged("doc-1", { document: { a: 2 } })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toHaveLength(1);
		expect(result[0]).toMatchObject({ kind: "docAdded", docRef: "doc-1", document: { a: 1 } });
	});

	test("repeated docChanged entries for the same docRef fold into one, keeping the first index but latest content", () => {
		const state = stateWithChangelog([
			docChanged("doc-1", { document: { a: 1 } }),
			docAdded("doc-2"),
			docChanged("doc-1", { document: { a: 2 } })
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toHaveLength(2);
		expect(result[0]).toMatchObject({ kind: "docChanged", docRef: "doc-1", document: { a: 2 } });
		expect(result[1]).toMatchObject({ kind: "docAdded", docRef: "doc-2" });
	});

	test("excludes root-document changes (cdmRootComputed and root docRef entries)", () => {
		const rootChange: Changelog.CdmRootComputed = {
			kind: "cdmRootComputed",
			document: {},
			documentModelName: "Root"
		};
		const rootDocChanged: Changelog.DocChanged.DocumentReplacement = {
			kind: "docChanged",
			docRef: DocumentGraph.ROOT_DOC_REF,
			document: {},
			documentModelName: "Root"
		};
		const state = stateWithChangelog([rootChange, rootDocChanged, docAdded("doc-1")]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([expect.objectContaining({ kind: "docAdded", docRef: "doc-1" })]);
	});

	test("unrelated doc and link changes are ordered globally: deletions, then modifications, then additions", () => {
		const state = stateWithChangelog([
			docAdded("doc-A"),
			linkAdded("link-B", "doc-A", "doc-B"),
			linkDeleted("link-C", "doc-C", "doc-D")
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.map((change) => change.kind)).toEqual(["linkDeleted", "docAdded", "linkAdded"]);
		expect(result[0]).toMatchObject({ linkId: "link-C" });
		expect(result[2]).toMatchObject({ linkId: "link-B" });
	});

	test("returns an empty list when the changelog is absent", () => {
		const state = { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor: {}, dataHolders: [] } } };

		expect(effectiveChanges(ACTIVITY_ID)(state)).toEqual([]);
	});
});
